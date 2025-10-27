// Check Supabase Tables and Data
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://mxnkwudqxtgduhenrgvm.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14bmt3dWRxeHRnZHVoZW5yZ3ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzODkwMDUsImV4cCI6MjA2ODk2NTAwNX0.yVugFF3oc0aRry4UddG8pGdarX0iNUq6g_ZrZJdz3gc'
);

async function checkDatabase() {
  console.log('🔍 Checking Supabase Database...');
  
  try {
    // Check farms table
    console.log('\n📋 Checking farms table...');
    const { data: farms, error: farmsError } = await supabase.from('farms').select('*').limit(5);
    if (farmsError) {
      console.log('❌ Farms error:', farmsError.message);
    } else {
      console.log('✅ Farms table exists!');
      console.log(`📊 Found ${farms.length} farms`);
      if (farms.length > 0) {
        console.log('🏠 Sample farm:', farms[0]);
      }
    }

    // Check fields table
    console.log('\n📋 Checking fields table...');
    const { data: fields, error: fieldsError } = await supabase.from('fields').select('*').limit(5);
    if (fieldsError) {
      console.log('❌ Fields error:', fieldsError.message);
    } else {
      console.log('✅ Fields table exists!');
      console.log(`📊 Found ${fields.length} fields`);
      if (fields.length > 0) {
        console.log('🌾 Sample field:', fields[0]);
      }
    }

    // Check crop_monitoring table
    console.log('\n📋 Checking crop_monitoring table...');
    const { data: monitoring, error: monitoringError } = await supabase.from('crop_monitoring').select('*').limit(5);
    if (monitoringError) {
      console.log('❌ Crop monitoring error:', monitoringError.message);
    } else {
      console.log('✅ Crop monitoring table exists!');
      console.log(`📊 Found ${monitoring.length} monitoring records`);
      if (monitoring.length > 0) {
        console.log('🔍 Sample monitoring:', monitoring[0]);
      }
    }

    // Check users
    console.log('\n📋 Checking users...');
    const { data: users, error: usersError } = await supabase.auth.admin.listUsers();
    if (usersError) {
      console.log('❌ Users error (need service role key)');
    } else {
      console.log('✅ Found users:', users.users.length);
    }

  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

checkDatabase();
