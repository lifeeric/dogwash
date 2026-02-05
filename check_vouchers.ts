import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkVoucherCodes() {
    console.log('=== Checking Service Codes ===');
    const { data: codes, error: codesError } = await supabase
        .from('service_codes')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5);

    if (codesError) {
        console.error('Error fetching service codes:', codesError);
    } else {
        console.log('Recent service codes:', JSON.stringify(codes, null, 2));
    }

    console.log('\n=== Checking Device Logs ===');
    const { data: logs, error: logsError } = await supabase
        .from('device_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5);

    if (logsError) {
        console.error('Error fetching device logs:', logsError);
    } else {
        console.log('Recent device logs:', JSON.stringify(logs, null, 2));
    }

    console.log('\n=== Checking Transactions ===');
    const { data: transactions, error: transError } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(3);

    if (transError) {
        console.error('Error fetching transactions:', transError);
    } else {
        console.log('Recent transactions:', JSON.stringify(transactions, null, 2));
    }
}

checkVoucherCodes();
