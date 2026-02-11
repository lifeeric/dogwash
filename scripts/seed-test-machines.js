const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase environment variables.");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
    console.log("🚀 Seeding test machines...");

    // 1. Get an owner profile
    const { data: owners } = await supabase
        .from('profiles')
        .select('id, email')
        .eq('role', 'owner')
        .limit(1);

    if (!owners || owners.length === 0) {
        console.error("❌ No owner found. Please create an owner user first.");
        return;
    }

    const owner = owners[0];
    console.log(`Using owner: ${owner.email}`);

    const testMachines = [
        { name: "Test Unit: North Station", owner_id: owner.id, status: "online", price_self_serve: 15, price_service: 35 },
        { name: "Test Unit: West Plaza", owner_id: owner.id, status: "offline", price_self_serve: 12, price_service: 30 },
        { name: "Test Unit: East Side Wash", owner_id: owner.id, status: "online", price_self_serve: 18, price_service: 40 },
        { name: "Test Unit: South Gate", owner_id: owner.id, status: "online", price_self_serve: 15, price_service: 35 },
    ];

    for (const m of testMachines) {
        const { data: machine, error: mError } = await supabase
            .from('machines')
            .insert(m)
            .select()
            .single();

        if (mError) {
            console.error(`❌ Error creating ${m.name}:`, mError.message);
            continue;
        }

        console.log(`✅ Created machine: ${machine.name} (${machine.id})`);

        // Create device key
        const keyValue = `pk_test_${Math.random().toString(36).substring(2, 10)}`;
        await supabase.from('device_keys').insert({
            machine_id: machine.id,
            key_value: keyValue
        });
        console.log(`   🔑 Generated test key: ${keyValue}`);
    }

    console.log("✨ Seeding complete.");
}

seed();
