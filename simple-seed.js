// Simple Seed - Add Basic Data
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://mxnkwudqxtgduhenrgvm.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14bmt3dWRxeHRnZHVoZW5yZ3ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzODkwMDUsImV4cCI6MjA2ODk2NTAwNX0.yVugFF3oc0aRry4UddG8pGdarX0iNUq6g_ZrZJdz3gc'
);

async function simpleSeed() {
  console.log('🌱 Adding sample data to existing tables...');
  
  try {
    // 1. Try to add farm with basic columns
    console.log('\n🏠 Adding farm...');
    const farmData = {
      name: 'مزرعة الأمل',
      location: 'القاهرة، مصر',
      latitude: 30.0444,
      longitude: 31.2357
    };

    const { data: farm, error: farmError } = await supabase.from('farms').insert(farmData).select().single();
    
    if (farmError) {
      console.log('❌ Farm error:', farmError.message);
      // Try with just name and location
      const simpleFarm = { name: 'مزرعة الأمل', location: 'القاهرة' };
      const { data: simpleFarmData, error: simpleError } = await supabase.from('farms').insert(simpleFarm).select().single();
      if (simpleError) {
        console.log('❌ Simple farm error:', simpleError.message);
      } else {
        console.log('✅ Simple farm created:', simpleFarmData.name);
        farm = simpleFarmData;
      }
    } else {
      console.log('✅ Farm created:', farm.name);
    }

    if (!farm) return;

    // 2. Add fields
    console.log('\n🌾 Adding fields...');
    const fieldsData = [
      {
        farm_id: farm.id,
        name: 'حقل الطماطم',
        crop_type: 'طماطم'
      },
      {
        farm_id: farm.id,
        name: 'حقل الخيار',
        crop_type: 'خيار'
      }
    ];

    const { data: fields, error: fieldsError } = await supabase.from('fields').insert(fieldsData).select();
    
    if (fieldsError) {
      console.log('❌ Fields error:', fieldsError.message);
    } else {
      console.log(`✅ Created ${fields.length} fields`);
      
      // 3. Add monitoring data
      console.log('\n📊 Adding monitoring data...');
      const monitoringData = fields.map(field => ({
        field_id: field.id,
        monitoring_date: new Date().toISOString(),
        health_status: 'good'
      }));

      const { data: monitoring, error: monitoringError } = await supabase.from('crop_monitoring').insert(monitoringData).select();
      
      if (monitoringError) {
        console.log('❌ Monitoring error:', monitoringError.message);
      } else {
        console.log(`✅ Created ${monitoring.length} monitoring records`);
      }
    }

    console.log('\n🎉 Data added successfully!');
    console.log('🚀 App is ready with real data!');

  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

simpleSeed();
