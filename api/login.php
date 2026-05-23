<?php
require_once 'db.php';

$database = new Database();
$db = $database->getConnection();

if (!$db) {
    jsonResponse(false, "Database connection failed");
}

$data = json_decode(file_get_contents("php://input"), true);

$email = sanitizeInput($data['email'] ?? '');
$password = $data['password'] ?? '';

if (empty($email) || empty($password)) {
    jsonResponse(false, "Email and password are required");
}

try {
    // Get user
    $query = "SELECT id, name, email, password FROM users WHERE email = :email";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $email);
    $stmt->execute();
    
    if ($stmt->rowCount() === 0) {
        jsonResponse(false, "Invalid credentials");
    }
    
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Verify password
    if (!verifyPassword($password, $user['password'])) {
        jsonResponse(false, "Invalid credentials");
    }
    
    // Generate new session token
    $sessionToken = generateToken(32);
    
    // Update session
    $query = "INSERT INTO user_sessions (user_id, token, expires_at) 
              VALUES (:user_id, :token, DATE_ADD(NOW(), INTERVAL 30 DAY))
              ON DUPLICATE KEY UPDATE token = :token2, expires_at = DATE_ADD(NOW(), INTERVAL 30 DAY)";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $user['id']);
    $stmt->bindParam(':token', $sessionToken);
    $stmt->bindParam(':token2', $sessionToken);
    $stmt->execute();
    
    // Check if user has active trial
    $query = "SELECT * FROM trials WHERE user_email = :email AND status = 'active'";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $email);
    $stmt->execute();
    
    $hasActiveTrial = $stmt->rowCount() > 0;
    
    jsonResponse(true, "Login successful", [
        'user_id' => $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'session_token' => $sessionToken,
        'has_trial' => $hasActiveTrial
    ]);
    
} catch (PDOException $e) {
    error_log("Login error: " . $e->getMessage());
    jsonResponse(false, "Server error");
}
?>