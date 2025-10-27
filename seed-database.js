// Seed Database with Sample Data
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://mxnkwudqxtgduhenrgvm.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14bmt3dWRxeHRnZHVoZW5yZ3ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzODkwMDUsImV4cCI6MjA2ODk2NTAwNX0.yVugFF3oc0aRry4UddG8pGdarX0iNUq6g_ZrZJdz3gc'
);

async function seedDatabase() {
  console.log('🌱 Seeding Adham AgriTech Database...');
  
  try {
    // 1. Create sample farm
    console.log('\n🏠 Creating sample farm...');
    const { data: farm, error: farmError } = await supabase.from('farms').insert({
      name: 'مزرعة الأمل',
      location: 'القاهرة، مصر',
      total_area: 50,
      latitude: 30.0444,
      longitude: 31.2357,
      description: 'مزرعة حديثة متخصصة في زراعة الخضروات'
    }).select().single();

    if (farmError) {
      console.log('❌ Farm error:', farmError.message);
      return;
    }
    console.log('✅ Farm created:', farm.name);

    // 2. Create sample fields
    console.log('\n🌾 Creating sample fields...');
    const fields = [
      {
        farm_id: farm.id,
        name: 'حقل الطماطم',
        area: 15,
        crop_type: 'طماطم',
        soil_type: 'طينية',
        latitude: 30.0450,
        longitude: 31.2360
      },
      {
        farm_id: farm.id,
        name: 'حقل الخيار',
        area: 10,
        crop_type: 'خيار',
        soil_type: 'رملية',
        latitude: 30.0440,
        longitude: 31.2350
      },
      {
        farm_id: farm.id,
        name: 'حقل البطاطس',
        area: 25,
        crop_type: 'بطاطس',
        soil_type: 'مختلطة',
        latitude: 30.0430,
        longitude: 31.2340
      }
    ];

    const { data: createdFields, error: fieldsError } = await supabase.from('fields').insert(fields).select();
    if (fieldsError) {
      console.log('❌ Fields error:', fieldsError.message);
      return;
    }
    console.log(`✅ Created ${createdFields.length} fields`);

    // 3. Create sample crop monitoring data
    console.log('\n📊 Creating crop monitoring data...');
    const monitoringData = createdFields.map(field => ({
      field_id: field.id,
      monitoring_date: new Date().toISOString(),
      ndvi_value: 0.65 + Math.random() * 0.2,
      evi_value: 0.45 + Math.random() * 0.2,
      health_status: 'good',
      temperature_celsius: 25 + Math.random() * 10,
      humidity_percent: 60 + Math.random() * 20,
      soil_moisture_percent: 40 + Math.random() * 30,
      rainfall_mm: Math.random() * 5,
      satellite_image_url: `https://picsum.photos/seed/${field.name}/400/300.jpg`,
      notes: `حالة ${field.name} جيدة جداً`
    }));

    const { data: createdMonitoring, error: monitoringError } = await supabase.from('crop_monitoring').insert(monitoringData).select();
    if (monitoringError) {
      console.log('❌ Monitoring error:', monitoringError.message);
      return;
    }
    console.log(`✅ Created ${createdMonitoring.length} monitoring records`);

    // 4. Summary
    console.log('\n🎉 Database seeded successfully!');
    console.log('📊 Summary:');
    console.log(`   🏠 Farms: 1`);
    console.log(`   🌾 Fields: ${createdFields.length}`);
    console.log(`   📊 Monitoring: ${createdMonitoring.length}`);
    console.log('\n🚀 Ready for testing!');

  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

seedDatabase();
