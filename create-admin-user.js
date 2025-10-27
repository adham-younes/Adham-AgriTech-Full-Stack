// Create Admin User using Service Role Key
const { createClient } = require('@supabase/supabase-js');

// You need to use SERVICE_ROLE_KEY for admin operations
const supabaseAdmin = createClient(
  'https://mxnkwudqxtgduhenrgvm.supabase.co',
  'YOUR_SERVICE_ROLE_KEY_HERE', // This should be from Supabase dashboard > Settings > API
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

async function createAdminUser() {
  console.log('🔥 Creating admin user...');
  
  try {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: 'adham@agritech.com',
      password: 'Adham123456',
      email_confirm: true,
      user_metadata: {
        name: 'Adham Admin',
        role: 'admin'
      }
    });
    
    if (error) {
      console.log('❌ Error:', error.message);
    } else {
      console.log('✅ Admin user created!');
      console.log('📧 Email: adham@agritech.com');
      console.log('🔑 Password: Adham123456');
      console.log('👤 User ID:', data.user?.id);
    }
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

createAdminUser();
