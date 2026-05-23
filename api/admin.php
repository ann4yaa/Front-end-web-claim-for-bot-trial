<?php
require_once 'db.php';

// Simple authentication untuk admin
$admin_key = "nayTradeAdmin2024"; // Ganti dengan key rahasia

$auth_header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if (strpos($auth_header, 'Bearer ') !== 0) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

$token = substr($auth_header, 7);
if ($token !== $admin_key) {
    http_response_code(401);
    echo json_encode(['error' => 'Invalid token']);
    exit;
}

$db = new Database();
$conn = $db->getConnection();

if (!$conn) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}

try {
    // Get semua users dengan devices mereka
    $query = "SELECT 
                u.id, u.email, u.created_at,
                COUNT(d.id) as device_count,
                SUM(d.trial_claimed) as trials_claimed,
                MAX(d.last_access) as last_device_access
              FROM users u
              LEFT JOIN devices d ON u.id = d.user_id
              GROUP BY u.id
              ORDER BY u.created_at DESC";
    
    $stmt = $conn->prepare($query);
    $stmt->execute();
    $users = $stmt->fetchAll();
    
    // Get semua devices
    $deviceQuery = "SELECT d.*, u.email FROM devices d 
                   LEFT JOIN users u ON d.user_id = u.id
                   ORDER BY d.created_at DESC";
    $deviceStmt = $conn->prepare($deviceQuery);
    $deviceStmt->execute();
    $devices = $deviceStmt->fetchAll();
    
    // Get activity logs
    $logQuery = "SELECT al.*, u.email FROM activity_logs al 
                LEFT JOIN users u ON al.user_id = u.id
                ORDER BY al.created_at DESC 
                LIMIT 100";
    $logStmt = $conn->prepare($logQuery);
    $logStmt->execute();
    $logs = $logStmt->fetchAll();
    
    echo json_encode([
        'success' => true,
        'stats' => [
            'total_users' => count($users),
            'total_devices' => count($devices),
            'active_trials' => array_reduce($devices, function($carry, $device) {
                return $carry + ($device['trial_claimed'] && strtotime($device['trial_ends_at']) > time() ? 1 : 0);
            }, 0)
        ],
        'users' => $users,
        'devices' => $devices,
        'logs' => $logs
    ]);
    
} catch(PDOException $e) {
    error_log("Admin query error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Server error']);
}
?>