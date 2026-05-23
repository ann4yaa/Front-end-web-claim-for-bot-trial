<?php
require_once 'db.php';

$database = new Database();
$db = $database->getConnection();

if (!$db) {
    jsonResponse(false, "Database connection failed");
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $action = $data['action'] ?? '';
        
        switch ($action) {
            case 'check_device':
                checkDevice($db, $data);
                break;
            case 'lock_device':
                lockDevice($db, $data);
                break;
            case 'start_trial':
                startTrial($db, $data);
                break;
            case 'download_bot':
                downloadBot($db, $data);
                break;
            default:
                jsonResponse(false, "Invalid action");
        }
        break;
        
    case 'GET':
        $action = $_GET['action'] ?? '';
        $deviceId = $_GET['device_id'] ?? '';
        $email = $_GET['email'] ?? '';
        
        switch ($action) {
            case 'get_device_status':
                getDeviceStatus($db, $deviceId, $email);
                break;
            case 'get_trial_info':
                getTrialInfo($db, $email);
                break;
            default:
                jsonResponse(false, "Invalid action");
        }
        break;
        
    default:
        jsonResponse(false, "Method not allowed");
}

function checkDevice($db, $data) {
    $email = sanitizeInput($data['email'] ?? '');
    $deviceId = sanitizeInput($data['device_id'] ?? '');
    
    if (empty($email) || empty($deviceId)) {
        jsonResponse(false, "Email and device ID are required");
    }
    
    try {
        // Check if device exists and is locked
        $query = "SELECT * FROM devices WHERE device_id = :device_id";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':device_id', $deviceId);
        $stmt->execute();
        
        $device = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($device) {
            // Device exists
            if ($device['is_locked']) {
                jsonResponse(false, "Device is locked", [
                    'status' => 'locked',
                    'locked_at' => $device['locked_at'],
                    'lock_reason' => $device['lock_reason']
                ]);
            } else {
                // Check if user has active trial
                $query = "SELECT * FROM trials WHERE user_email = :email AND status = 'active'";
                $stmt = $db->prepare($query);
                $stmt->bindParam(':email', $email);
                $stmt->execute();
                
                $trial = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($trial) {
                    // User has active trial
                    if ($trial['device_id'] === $deviceId) {
                        // Trial is on this device
                        jsonResponse(true, "Trial active on this device", [
                            'status' => 'active',
                            'trial' => $trial
                        ]);
                    } else {
                        // Trial is on different device
                        jsonResponse(false, "Trial active on different device", [
                            'status' => 'different_device'
                        ]);
                    }
                } else {
                    // No active trial, check for expired trial
                    $query = "SELECT * FROM trials WHERE user_email = :email ORDER BY trial_end DESC LIMIT 1";
                    $stmt = $db->prepare($query);
                    $stmt->bindParam(':email', $email);
                    $stmt->execute();
                    
                    $lastTrial = $stmt->fetch(PDO::FETCH_ASSOC);
                    
                    if ($lastTrial) {
                        $trialEnd = new DateTime($lastTrial['trial_end']);
                        $now = new DateTime();
                        
                        if ($trialEnd < $now && !$lastTrial['bot_downloaded']) {
                            // Trial expired but bot not downloaded
                            jsonResponse(true, "Eligible for new trial", [
                                'status' => 'expired_no_bot'
                            ]);
                        } elseif ($lastTrial['bot_downloaded']) {
                            // Bot was downloaded, device should be locked
                            lockDeviceManually($db, $deviceId, $email, 'bot_downloaded_previous');
                            jsonResponse(false, "Device locked", [
                                'status' => 'locked'
                            ]);
                        }
                    } else {
                        // New user, eligible for trial
                        jsonResponse(true, "Eligible for trial", [
                            'status' => 'eligible'
                        ]);
                    }
                }
            }
        } else {
            // New device
            jsonResponse(true, "New device detected", [
                'status' => 'eligible'
            ]);
        }
        
    } catch (PDOException $e) {
        error_log("Check device error: " . $e->getMessage());
        jsonResponse(false, "Server error");
    }
}

function startTrial($db, $data) {
    $email = sanitizeInput($data['email'] ?? '');
    $deviceId = sanitizeInput($data['device_id'] ?? '');
    $deviceName = sanitizeInput($data['device_name'] ?? 'Unknown Device');
    
    if (empty($email) || empty($deviceId)) {
        jsonResponse(false, "Email and device ID are required");
    }
    
    try {
        $db->beginTransaction();
        
        // Calculate trial dates
        $trialStart = date('Y-m-d H:i:s');
        $trialEnd = date('Y-m-d H:i:s', strtotime('+7 days'));
        
        // Create or update device record
        $query = "INSERT INTO devices (device_id, user_email, device_name, is_locked, created_at) 
                  VALUES (:device_id, :email, :device_name, 0, NOW())
                  ON DUPLICATE KEY UPDATE 
                  user_email = :email2, device_name = :device_name2, last_access = NOW()";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':device_id', $deviceId);
        $stmt->bindParam(':email', $email);
        $stmt->bindParam(':device_name', $deviceName);
        $stmt->bindParam(':email2', $email);
        $stmt->bindParam(':device_name2', $deviceName);
        $stmt->execute();
        
        // Create trial record
        $query = "INSERT INTO trials (user_email, device_id, trial_start, trial_end, status, bot_downloaded) 
                  VALUES (:email, :device_id, :trial_start, :trial_end, 'active', 0)";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':email', $email);
        $stmt->bindParam(':device_id', $deviceId);
        $stmt->bindParam(':trial_start', $trialStart);
        $stmt->bindParam(':trial_end', $trialEnd);
        $stmt->execute();
        
        $trialId = $db->lastInsertId();
        
        $db->commit();
        
        jsonResponse(true, "Trial started successfully", [
            'trial_id' => $trialId,
            'trial_start' => $trialStart,
            'trial_end' => $trialEnd,
            'device_id' => $deviceId
        ]);
        
    } catch (PDOException $e) {
        $db->rollBack();
        error_log("Start trial error: " . $e->getMessage());
        jsonResponse(false, "Failed to start trial");
    }
}

function downloadBot($db, $data) {
    $email = sanitizeInput($data['email'] ?? '');
    $deviceId = sanitizeInput($data['device_id'] ?? '');
    
    if (empty($email) || empty($deviceId)) {
        jsonResponse(false, "Email and device ID are required");
    }
    
    try {
        $db->beginTransaction();
        
        // Lock the device
        $query = "UPDATE devices SET is_locked = 1, locked_at = NOW(), lock_reason = 'bot_downloaded' 
                  WHERE device_id = :device_id";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':device_id', $deviceId);
        $stmt->execute();
        
        // Update trial record
        $query = "UPDATE trials SET bot_downloaded = 1, download_count = COALESCE(download_count, 0) + 1, 
                  bot_downloaded_at = NOW() 
                  WHERE user_email = :email AND device_id = :device_id AND status = 'active'";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':email', $email);
        $stmt->bindParam(':device_id', $deviceId);
        $stmt->execute();
        
        // Create download record
        $query = "INSERT INTO downloads (user_email, device_id, download_time, file_type) 
                  VALUES (:email, :device_id, NOW(), 'bot_file')";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':email', $email);
        $stmt->bindParam(':device_id', $deviceId);
        $stmt->execute();
        
        $db->commit();
        
        // Generate bot file content
        $botContent = generateBotFile($email, $deviceId);
        
        jsonResponse(true, "Bot download successful", [
            'bot_content' => $botContent,
            'filename' => "nayTrade_Bot_" . substr($deviceId, 0, 8) . ".py",
            'device_locked' => true
        ]);
        
    } catch (PDOException $e) {
        $db->rollBack();
        error_log("Download bot error: " . $e->getMessage());
        jsonResponse(false, "Failed to download bot");
    }
}

function generateBotFile($email, $deviceId) {
    $expiryDate = date('Y-m-d H:i:s', strtotime('+7 days'));
    
    $content = <<<EOT
#!/usr/bin/env python3
# nayTrade AI Trading Bot v1.0
# Licensed to: {$email}
# Device ID: {$deviceId}
# Expiry Date: {$expiryDate}
# Do not share this file!

import hashlib
import time
import requests
import json
from datetime import datetime

class NayTradeBot:
    def __init__(self, email, device_id):
        self.email = email
        self.device_id = device_id
        self.auth_token = self.generate_auth_token()
        self.api_url = "https://api.naytrade.com"
        self.last_update = datetime.now()
        
    def generate_auth_token(self):
        # Generate unique token based on email and device
        secret = f"{self.email}:{self.device_id}:{int(time.time())}"
        return hashlib.sha256(secret.encode()).hexdigest()
    
    def check_license(self):
        # Check if license is valid
        expiry_date = datetime.strptime("{$expiryDate}", "%Y-%m-%d %H:%M:%S")
        current_date = datetime.now()
        
        if current_date > expiry_date:
            print("License has expired. Please renew your subscription.")
            return False
        
        print(f"License valid until: {expiry_date}")
        print(f"Licensed to: {self.email}")
        print(f"Device: {self.device_id}")
        return True
    
    def start_trading(self):
        if not self.check_license():
            return False
        
        print("Starting nayTrade AI Trading Bot...")
        print("Bot initialized successfully!")
        return True

if __name__ == "__main__":
    # Initialize bot
    bot = NayTradeBot("{$email}", "{$deviceId}")
    
    # Start trading
    if bot.start_trading():
        print("Trading bot is ready to use!")
    else:
        print("Failed to start trading bot. Please check your license.")

EOT;
    
    return $content;
}

function getDeviceStatus($db, $deviceId, $email) {
    if (empty($deviceId) || empty($email)) {
        jsonResponse(false, "Device ID and email are required");
    }
    
    try {
        $query = "SELECT d.*, t.trial_end, t.status as trial_status, t.bot_downloaded 
                  FROM devices d 
                  LEFT JOIN trials t ON d.device_id = t.device_id AND t.user_email = :email 
                  WHERE d.device_id = :device_id";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':device_id', $deviceId);
        $stmt->bindParam(':email', $email);
        $stmt->execute();
        
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($result) {
            jsonResponse(true, "Device status retrieved", $result);
        } else {
            jsonResponse(false, "Device not found");
        }
        
    } catch (PDOException $e) {
        error_log("Get device status error: " . $e->getMessage());
        jsonResponse(false, "Server error");
    }
}

function lockDeviceManually($db, $deviceId, $email, $reason) {
    try {
        $query = "UPDATE devices SET is_locked = 1, locked_at = NOW(), lock_reason = :reason 
                  WHERE device_id = :device_id";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':device_id', $deviceId);
        $stmt->bindParam(':reason', $reason);
        $stmt->execute();
        
        return true;
    } catch (PDOException $e) {
        error_log("Lock device error: " . $e->getMessage());
        return false;
    }
}
?>