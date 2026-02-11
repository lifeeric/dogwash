#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

/**
 * PetScrub IoT Firmware - v4.0 Cloud Bridge
 * 
 * Instructions:
 * 1. Set your WiFi credentials.
 * 2. Get your 'Device Key' from the PetScrub Admin Dashboard.
 * 3. Update the 'syncUrl' to your deployed site.
 * 4. Adjust GPIO pins below if using specific ESP32 board layouts.
 */

// --- CONFIGURATION ---
const char* ssid = "Ramzan Flat";
const char* password = "ramzan3737";
const char* deviceKey = "pk_device_w0vmdt9z1ssetk9n8ofyvr"; // Replace with key from Admin Dashboard
const char* syncUrl = "https://dogwash.vercel.app/api/device/sync"; // YOUR DEPLOYED URL

// --- ESP32 PINOUT ---
int pump_water = 12;      // GPIO12
int pump_shampoo = 13;    // GPIO13
int pump_cooling = 14;    // GPIO14
int water_speed_pin = 34; // GPIO34 (ADC1)
int shampoo_speed_pin = 35;// GPIO35 (ADC1)
int cooling_speed_pin = 32;// GPIO32 (ADC1)
int temp_in = 33;         // GPIO33 (ADC1)
int training_mode = 25;   // GPIO25
int wash_mode = 26;       // GPIO26
int rinse_mode = 27;      // GPIO27
int dry_mode = 32;        // GPIO32
int blower_60 = 22;       // GPIO22
int blower_100 = 23;      // GPIO23
int error_led = 2;        // Internal LED or External LED on GPIO2

// --- GLOBAL STATE ---
int cooling_on = 37; 
int cooling_off = 27; 
int max_temp = 50;
int min_temp = 5;
unsigned long time_elapsed;
unsigned long activeUntil = 0; // Unix timestamp for cloud activation
unsigned long lastPollTime = 0;
unsigned long serverTimeAtLastSync = 0; 
const unsigned long pollInterval = 5000; // Poll every 5s

void setup() {
  Serial.begin(115200);
  
  // Initialize Pins
  pinMode(pump_water, OUTPUT);
  pinMode(pump_shampoo, OUTPUT);
  pinMode(pump_cooling, OUTPUT);
  pinMode(training_mode, INPUT_PULLDOWN); // Ensure proper input state
  pinMode(wash_mode, INPUT_PULLDOWN);
  pinMode(rinse_mode, INPUT_PULLDOWN);
  pinMode(dry_mode, INPUT_PULLDOWN);
  pinMode(blower_60, OUTPUT);
  pinMode(blower_100, OUTPUT);
  pinMode(error_led, OUTPUT);
  
  // Power up shutdown
  shutdown_op();

  // WiFi Setup
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
    digitalWrite(error_led, !digitalRead(error_led)); // Blink during connection
  }
  Serial.println("\nWiFi Connected!");
  digitalWrite(error_led, LOW);
}

void loop() {
  time_elapsed = millis() / 1000;
  
  // 1. Sync with Cloud Backend
  if (millis() - lastPollTime > pollInterval) {
    syncWithCloud();
    lastPollTime = millis();
  }

  // 2. Safety Check (Hardware & Software)
  digitalWrite(error_led, LOW);
  temperature_cooling_op();

  // 3. CLOUD SAFETY LOCK
  // If activeUntil is in the past, force shutdown and ignore physical buttons
  unsigned long currentUnix = getEstimatedUnixTime(); 
  bool isCloudActive = (activeUntil > currentUnix);

  if (!isCloudActive) {
    if (time_elapsed % 2 == 0) Serial.println("WAITING FOR ACTIVATION (SCAN QR)");
    shutdown_op();
    return; // Exit loop, do not process modes
  }

  // 4. Mode Execution (Only if Cloud is active)
  if (digitalRead(training_mode)) { run_training_mode(); return; }
  if (digitalRead(wash_mode))     { run_wash_mode();     return; }
  if (digitalRead(rinse_mode))    { run_rinse_mode();    return; }
  if (digitalRead(dry_mode))      { run_dry_mode();      return; }
}

void syncWithCloud() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(syncUrl);
  http.addHeader("x-device-key", deviceKey);
  
  int httpCode = http.GET();
  if (httpCode == 200) {
    String payload = http.getString();
    DynamicJsonDocument doc(1024);
    deserializeJson(doc, payload);
    activeUntil = doc["active_until"];
    serverTimeAtLastSync = doc["server_time"];
    
    // Log the remaining time
    long remaining = (long)activeUntil - (long)doc["server_time"];
    if (remaining > 0) {
      Serial.print("SESSION ACTIVE. Seconds remaining: ");
      Serial.println(remaining);
    }
  } else {
    Serial.print("Sync Error: ");
    Serial.println(httpCode);
  }
  http.end();
}

unsigned long getEstimatedUnixTime() {
  // Use the server time we got from the last successful sync
  // plus the time elapsed since that sync
  return serverTimeAtLastSync + ((millis() - lastPollTime) / 1000);
}

void shutdown_op() {
  digitalWrite(pump_water, LOW);
  digitalWrite(pump_shampoo, LOW);
  digitalWrite(pump_cooling, LOW);
  digitalWrite(blower_60, LOW);
  digitalWrite(blower_100, LOW);
}

// Mode Logic (Preserved from v3)
void run_dry_mode() {
  Serial.println("MODE: Dry");
  digitalWrite(blower_100, HIGH);
  digitalWrite(pump_water, LOW);
  digitalWrite(pump_shampoo, LOW);
}

void run_rinse_mode() {
  Serial.println("MODE: Rinse");
  digitalWrite(blower_100, HIGH);
  digitalWrite(pump_shampoo, LOW);
  analogWrite(pump_water, 180); // Fixed speed for demo
}

void run_wash_mode() {
  Serial.println("MODE: Wash");
  digitalWrite(blower_100, HIGH);
  digitalWrite(pump_water, LOW);
  analogWrite(pump_shampoo, 180);
}

void run_training_mode() {
  Serial.println("MODE: Training");
  digitalWrite(blower_60, HIGH);
  digitalWrite(blower_100, LOW);
  digitalWrite(pump_water, LOW);
  digitalWrite(pump_shampoo, LOW);
}

void temperature_cooling_op() {
  int val = analogRead(temp_in);
  float voltage = val * (3.3 / 4095.0); // ESP32 is 3.3V and 12-bit
  float temperature = (voltage - 0.5) * 100; // TMP36 common calc
  
  if (temperature > max_temp || temperature < min_temp) {
    digitalWrite(error_led, HIGH);
    shutdown_op();
  }
}
