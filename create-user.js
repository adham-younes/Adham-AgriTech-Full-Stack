// Create Test User in Supabase
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://mxnkwudqxtgduhenrgvm.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14bmt3dWRxeHRnZHVoZW5yZ3ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzODkwMDUsImV4cCI6MjA2ODk2NTAwNX0.yVugFF3oc0aRry4UddG8pGdarX0iNUq6g_ZrZJdz3gc'
);

async function createTestUser() {
  console.log('🔥 Creating test user for Adham AgriTech...');
  
  try {
    const { data, error } = await supabase.auth.signUp({
      email: 'adham@agritech.com',
      password: 'Adham123456',
      options: {
        data: {
          name: 'Adham User',
          role: 'admin'
        }
      }
    });
    
    if (error) {
      console.log('❌ Error creating user:', error.message);
    } else {
      console.log('✅ User created successfully!');
      console.log('📧 Email: adham@agritech.com');
      console.log('🔑 Password: Adham123456');
      console.log('👤 User ID:', data.user?.id);
    }
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

createTestUser();
