<?php
require_once 'db.php';

$database = new Database();
$db = $database->getConnection();

if (!$db) {
    jsonResponse(false, "Database connection failed");
}

$data = json_decode(file_get_contents("php://input"), true);

$name = sanitizeInput($data['name'] ?? '');
$email = sanitizeInput($data['email'] ?? '');
$password = $data['password'] ?? '';

if (empty($name) || empty($email) || empty($password)) {
    jsonResponse(false, "All fields are required");
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(false, "Invalid email format");
}

if (strlen($password) < 6) {
    jsonResponse(false, "Password must be at least 6 characters");
}

try {
    // Check if email already exists
    $query = "SELECT id FROM users WHERE email = :email";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $email);
    $stmt->execute();
    
    if ($stmt->rowCount() > 0) {
        jsonResponse(false, "Email already registered");
    }
    
    // Hash password
    $hashedPassword = hashPassword($password);
    
    // Generate verification token
    $verifyToken = generateToken(32);
    
    // Insert user
    $query = "INSERT INTO users (name, email, password, verify_token, created_at) 
              VALUES (:name, :email, :password, :token, NOW())";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':name', $name);
    $stmt->bindParam(':email', $email);
    $stmt->bindParam(':password', $hashedPassword);
    $stmt->bindParam(':token', $verifyToken);
    
    if ($stmt->execute()) {
        $userId = $db->lastInsertId();
        
        // Generate session token
        $sessionToken = generateToken(32);
        
        // Store session
        $query = "INSERT INTO user_sessions (user_id, token, expires_at) 
                  VALUES (:user_id, :token, DATE_ADD(NOW(), INTERVAL 30 DAY))";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':user_id', $userId);
        $stmt->bindParam(':token', $sessionToken);
        $stmt->execute();
        
        jsonResponse(true, "Registration successful", [
            'user_id' => $userId,
            'name' => $name,
            'email' => $email,
            'session_token' => $sessionToken,
            'has_trial' => false
        ]);
    } else {
        jsonResponse(false, "Registration failed");
    }
    
} catch (PDOException $e) {
    error_log("Registration error: " . $e->getMessage());
    jsonResponse(false, "Server error");
}
?>