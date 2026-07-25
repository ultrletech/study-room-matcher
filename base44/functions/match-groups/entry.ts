import { createClientFromRequest } from "npm:@base44/sdk";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Service role lets us read/write EVERY student's records,
    // not just the person who called this function.
    const db = base44.asServiceRole.entities;

    // 1. Get every availability slot that hasn't been matched into a group yet.
    const unmatchedSlots = await db.Availability.filter({
      matched_group_id: null,
    });

    // 2. Group those slots by "date + slot" (e.g. "2026-07-27|2-4pm").
    const buckets: Record<string, typeof unmatchedSlots> = {};
    for (const slot of unmatchedSlots) {
      const key = `${slot.date}|${slot.slot}`;
      if (!buckets[key]) buckets[key] = [];
      buckets[key].push(slot);
    }

    const groupsCreated = [];

    // 3. For each bucket with 2+ students, form a study group.
    for (const key in buckets) {
      const slotsInBucket = buckets[key];
      if (slotsInBucket.length < 2) continue; // need at least 2 people to form a group

      const [date, slot] = key.split("|");
      const memberIds = slotsInBucket.map((s) => s.student_id);
      const day = slotsInBucket[0].day; // all slots in this bucket share the same day

      // Create the group.
      const newGroup = await db.StudyGroup.create({
        member_ids: memberIds,
        day,
        date,
        slot,
        status: "active",
      });

      // Mark each availability record as matched into this group.
      for (const availabilitySlot of slotsInBucket) {
        await db.Availability.update(availabilitySlot.id, {
          matched_group_id: newGroup.id,
        });
      }

      groupsCreated.push(newGroup);
    }

    return Response.json({
      success: true,
      groupsCreated: groupsCreated.length,
      groups: groupsCreated,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});