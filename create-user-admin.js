// Create Admin User with SERVICE_ROLE_KEY
const { createClient } = require('@supabase/supabase-js');

// استبدل YOUR_SERVICE_ROLE_KEY_HERE بالـ key الحقيقي
const SERVICE_ROLE_KEY = 'YOUR_SERVICE_ROLE_KEY_HERE';

const supabaseAdmin = createClient(
  'https://mxnkwudqxtgduhenrgvm.supabase.co',
  SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

async function createAdminUser() {
  console.log('🔥 Creating admin user for Adham AgriTech...');
  
  try {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: 'adham@agritech.com',
      password: 'Adham123456',
      email_confirm: true,
      user_metadata: {
        name: 'Adham Admin',
        role: 'admin',
        farm_name: 'Adham Farm'
      }
    });
    
    if (error) {
      console.log('❌ Error creating user:', error.message);
      console.log('🔧 Make sure SERVICE_ROLE_KEY is correct!');
    } else {
      console.log('✅ Admin user created successfully!');
      console.log('📧 Email: adham@agritech.com');
      console.log('🔑 Password: Adham123456');
      console.log('👤 User ID:', data.user?.id);
      console.log('🎯 User can now login to the app!');
    }
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

createAdminUser();
