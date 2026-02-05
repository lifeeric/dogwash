import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkVoucherStatus() {
    const code = '642271';

    const { data, error } = await supabase
        .from('service_codes')
        .select('*')
        .eq('code', code);

    if (error) {
        console.error('Error:', error);
    } else {
        console.log('Voucher 642271 status:', JSON.stringify(data, null, 2));
    }
}

checkVoucherStatus();
