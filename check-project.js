// Check which Supabase project we're using
const { createClient } = require('@supabase/supabase-js');

const PROJECT_URL = 'https://mxnkwudqxtgduhenrgvm.supabase.co';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14bmt3dWRxeHRnZHVoZW5yZ3ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzODkwMDUsImV4cCI6MjA2ODk2NTAwNX0.yVugFF3oc0aRry4UddG8pGdarX0iNUq6g_ZrZJdz3gc';

const supabase = createClient(PROJECT_URL, ANON_KEY);

async function checkProject() {
  console.log('🔍 Checking Supabase Project...');
  console.log('🌐 URL:', PROJECT_URL);
  
  try {
    // Test connection
    const { data, error } = await supabase.from('farms').select('count').single();
    
    if (error) {
      console.log('❌ Error:', error.message);
      
      if (error.message.includes('does not exist')) {
        console.log('🔧 Tables not found - need to create them');
      } else if (error.message.includes('permission')) {
        console.log('🔧 Permission issue - check RLS policies');
      }
    } else {
      console.log('✅ Connection successful!');
      console.log('📊 Farms count:', data.count || 0);
    }
    
    // Check if we can access the project info
    console.log('\n🎯 Project Info:');
    console.log('📧 Dashboard: https://supabase.com/dashboard/project/mxnkwudqxtgduhenrgvm');
    console.log('🔑 Project ID: mxnkwudqxtgduhenrgvm');
    
  } catch (error) {
    console.log('❌ Connection error:', error.message);
  }
}

checkProject();
