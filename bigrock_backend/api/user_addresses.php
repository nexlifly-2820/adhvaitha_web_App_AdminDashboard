<?php
// Closed on 23 Dec 2026. This used to send back any customer's saved addresses for a user_id,
// with no login check. The app now reads a customer's own addresses from the admin
// (GET https://admin.adhvaithafoods.in/api/me/addresses, login required).
header('Content-Type: application/json');
http_response_code(410);
echo json_encode([]);
