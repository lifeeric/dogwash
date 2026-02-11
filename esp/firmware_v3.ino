//Pinout Declarations
int pump_water = 9; //D9 for water pump
int pump_shampoo = 10; //D10 for shampoo pump
int pump_cooling = 11; //D11 for cooling pump
int water_speed = 0; //A0 as water speed control
int shampoo_speed = 1; //A1 as shampoo speed control
int cooling_speed = 2; //A2 as cooling speed control
int temp_in = A3; //A3 as temperature sensor input
int training_mode = 2; //D2 for training mode
int wash_mode = 3; //D3 for wash mode
int rinse_mode = 4; //D4 for dry mode
int dry_mode = 5; //D5 for dry mode
int blower_60 = 6; //D6 for blower 60%
int blower_100 = 7; //D7 for blower 100%
int error = 8; //D8 for error indicator

//Global Variables
int cooling_on = 37; //cooling on Celcius value
int cooling_off = 27; // cooling off Celcius value
//for temp calc --> Vout = 500mV + 0.01*Temp (in volts)
//for adc val --> Vout/5.0 * 1024 (bit value)
int val; //variable for ADC measurements
int val2 = cooling_on; //variable for trip temperature
int temp; //variable for temperature measurement
int max_temp = 50; //max temp Celcius value - shut off if above 50degC
int min_temp = 5; //min temp Celcius value - shut off if below 5 degC
unsigned long time; //time since power up in sec

void setup() 
{
  setup_MCU();
}

void loop() 
{
  time = millis() / 1000;
  Serial.print("Time Ellapsed = ");
  Serial.println(time);
  digitalWrite(error,LOW); //reset error status LED
  
  check_switch(); //check to see if switch is connected
  temperature_cooling_op(); //measure temperature and turn on cooling pump
  
  if(digitalRead(training_mode)) //in training mode
  {
    run_training_mode();
    return;
  }
  
  if(digitalRead(wash_mode)) //in wash mode
  {
    run_wash_mode(); 
    return; 
  }

  if(digitalRead(rinse_mode))
  {
    run_rinse_mode();
    return;
  }
  
  if(digitalRead(dry_mode))
  {
    run_dry_mode();
    return;
  }
}


//functions
void setup_MCU()
{
  pinMode(pump_water, OUTPUT);  // sets the pin as output
  pinMode(pump_shampoo, OUTPUT);  // sets the pin as output
  pinMode(pump_cooling, OUTPUT);  // sets the pin as output
  pinMode(training_mode, OUTPUT);  // sets the pin as output
  pinMode(wash_mode, OUTPUT);  // sets the pin as output
  pinMode(rinse_mode, OUTPUT);  // sets the pin as output
  pinMode(dry_mode, OUTPUT);  // sets the pin as output
  pinMode(blower_60, OUTPUT);  // sets the pin as output
  pinMode(blower_100, OUTPUT);  // sets the pin as output
  pinMode(error, OUTPUT);  // sets the pin as output
  Serial.begin(9600); //start serial comm port
}

void check_switch()
{
  if(digitalRead(training_mode) == 0 && digitalRead(wash_mode) == 0
   && digitalRead(rinse_mode) == 0 && digitalRead(dry_mode) == 0)
   {
     digitalWrite(error,HIGH); //set error status LED ON
     Serial.println("switch error"); //write issue to serial port
     shutdown_op();
     return;
   }

  if(digitalRead(training_mode) == 1 && digitalRead(wash_mode) == 1
   && digitalRead(rinse_mode) == 1 && digitalRead(dry_mode) == 1)
   {
     digitalWrite(error,HIGH); //set error status LED ON
     Serial.println("switch error"); //write issue to serial port
     shutdown_op();
     return;
   }
   
}

void shutdown_op()
{
  digitalWrite(pump_water,LOW); //turn off water pump
  digitalWrite(pump_shampoo,LOW); //turn off shampoo pump
  digitalWrite(pump_cooling,LOW); //turn off cooling pump
  digitalWrite(blower_60,LOW); //turn blower off at 60%
  digitalWrite(blower_100,LOW); //turn blower off at 100% 
  return;
}

void run_dry_mode()
{
  if(digitalRead(training_mode) || digitalRead(wash_mode) || digitalRead(rinse_mode))//check for switch defects
  {
    digitalWrite(error,HIGH); //set error status LED ON
    Serial.println("input switch issue"); //write issue to serial port
    shutdown_op(); 
    return;
  }
  Serial.println("dry mode");
  digitalWrite(blower_60,LOW); //turn blower off at 60%
  digitalWrite(blower_100,HIGH); //turn blower on at 100% 
  digitalWrite(pump_water,LOW); //turn off water pump
  digitalWrite(pump_shampoo,LOW); //turn off shampoo pump
}

void run_rinse_mode()
{
  if(digitalRead(training_mode) || digitalRead(wash_mode) || digitalRead(dry_mode))//check for switch defects
    {
      digitalWrite(error,HIGH); //set error status LED ON
      Serial.println("input switch issue"); //write issue to serial port
      shutdown_op(); 
      return;
    }
  Serial.println("rinse mode");
  digitalWrite(blower_60,LOW); //turn blower off at 60%
  digitalWrite(blower_100,HIGH); //turn blower on at 100% 
  digitalWrite(pump_shampoo,LOW); //turn off shampoo pump
  val = analogRead(water_speed); //read water pump speed setting
  analogWrite(pump_water,val/4); //turn on water pump
}

void run_wash_mode()
{
  if(digitalRead(training_mode) || digitalRead(rinse_mode) || digitalRead(dry_mode))//check for switch defects
    {
      digitalWrite(error,HIGH); //set error status LED ON
      Serial.println("input switch issue"); //write issue to serial port
      shutdown_op();
      return;
    }
    Serial.println("wash mode");
    digitalWrite(blower_60,LOW); //turn blower off at 60%
    digitalWrite(blower_100,HIGH); //turn blower on at 100% 
//    val = analogRead(water_speed); //read water pump speed setting
//    analogWrite(pump_water,val/4); //turn on water pump
    digitalWrite(pump_water,LOW); //turn off water pump
    val = analogRead(shampoo_speed); //read shampoo pump speed setting
    analogWrite(pump_shampoo,val/4); //turn on shampoo pump

}

void run_training_mode()
{
    if(digitalRead(wash_mode) || digitalRead(rinse_mode) || digitalRead(dry_mode))//check for switch defects
    {
      digitalWrite(error,HIGH); //set error status LED ON
      Serial.println("switch issue"); //write issue to serial port
      shutdown_op();
      return;
    }
    Serial.println("training mode");
    digitalWrite(blower_60,HIGH); //turn blower on at 60%  
    digitalWrite(blower_100,LOW); //turn blower off at 100% 
    digitalWrite(pump_water,LOW); //turn off water pump
    digitalWrite(pump_shampoo,LOW); //turn off shampoo pump
}

void temperature_cooling_op()
{
  float temperature_value;
  temp = 0;
  for(int i = 1; i < 20; i++) //make 20 temperature measurements
  {
    temp += analogRead(temp_in);
  }
  temp = temp / 20; //take average temperature

  temperature_value = (((float)temp * 5.0 / 1023) - 0.65) / 0.01;
  Serial.print("Temperature = ");
  Serial.println(temperature_value);
  
  if(temperature_value > val2 && temperature_value < max_temp)
  {
    val = analogRead(cooling_speed); //read cooling pump speed setting
    analogWrite(pump_cooling,val/4); //turn on cooling pump
    val2 = cooling_off; //lower trigger value
  }
  else if(temperature_value > max_temp)
  {
     Serial.println("over max temperature"); //write issue to serial port
     shutdown_op();
  }
  else if(temperature_value < min_temp)
  {
     Serial.println("under min temperature"); //write issue to serial port
     shutdown_op();
  }
  else  
  {
    digitalWrite(pump_cooling,LOW); //turn off cooling pump  
    val2 = cooling_on; //increase trigger value
  }
}
