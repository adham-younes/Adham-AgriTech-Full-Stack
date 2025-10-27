// Check Table Schema
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://mxnkwudqxtgduhenrgvm.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14bmt3dWRxeHRnZHVoZW5yZ3ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzODkwMDUsImV4cCI6MjA2ODk2NTAwNX0.yVugFF3oc0aRry4UddG8pGdarX0iNUq6g_ZrZJdz3gc'
);

async function checkSchema() {
  console.log('🔍 Checking table schemas...');
  
  try {
    // Try to get column info by attempting selects
    console.log('\n🏠 Farms table columns:');
    const { data: farms, error: farmsError } = await supabase.from('farms').select('*').limit(1);
    if (farmsError) {
      console.log('❌ Farms error:', farmsError.message);
    } else if (farms.length > 0) {
      console.log('📋 Columns:', Object.keys(farms[0]));
    } else {
      console.log('📋 Table is empty, but exists');
    }

    console.log('\n🌾 Fields table columns:');
    const { data: fields, error: fieldsError } = await supabase.from('fields').select('*').limit(1);
    if (fieldsError) {
      console.log('❌ Fields error:', fieldsError.message);
    } else if (fields.length > 0) {
      console.log('📋 Columns:', Object.keys(fields[0]));
    } else {
      console.log('📋 Table is empty, but exists');
    }

    console.log('\n📊 Crop monitoring table columns:');
    const { data: monitoring, error: monitoringError } = await supabase.from('crop_monitoring').select('*').limit(1);
    if (monitoringError) {
      console.log('❌ Monitoring error:', monitoringError.message);
    } else if (monitoring.length > 0) {
      console.log('📋 Columns:', Object.keys(monitoring[0]));
    } else {
      console.log('📋 Table is empty, but exists');
    }

  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

checkSchema();
