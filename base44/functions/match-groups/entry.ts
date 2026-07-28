import { createClientFromRequest } from "npm:@base44/sdk";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const db = base44.asServiceRole.entities;

    // 1. Get every availability slot that hasn't been matched into a group yet.
    const unmatchedSlots = await db.Availability.filter({
      matched_group_id: null,
    });

    // 2. Group those slots by "date + slot".
    const buckets: Record<string, typeof unmatchedSlots> = {};
    for (const slot of unmatchedSlots) {
      const key = `${slot.date}|${slot.slot}`;
      if (!buckets[key]) buckets[key] = [];
      buckets[key].push(slot);
    }

    // 3. Get all currently active groups, so we can join late arrivals to them
    //    instead of creating duplicate groups for the same date+slot.
    const activeGroups = await db.StudyGroup.filter({ status: "active" });

    const groupsCreated = [];
    const groupsJoined = [];

    for (const key in buckets) {
      const slotsInBucket = buckets[key];
      const [date, slot] = key.split("|");
      const day = slotsInBucket[0].day;

      // Does an active group already exist for this exact date + slot?
      const existingGroup = activeGroups.find(
        (g) => g.date === date && g.slot === slot
      );

      if (existingGroup) {
        // Add these new students to the existing group instead of making a new one.
        const newMemberIds = slotsInBucket
          .map((s) => s.student_id)
          .filter((id) => !existingGroup.member_ids.includes(id));

        if (newMemberIds.length > 0) {
          const updatedMembers = [...existingGroup.member_ids, ...newMemberIds];
          await db.StudyGroup.update(existingGroup.id, {
            member_ids: updatedMembers,
          });
          existingGroup.member_ids = updatedMembers; // keep local copy in sync
          groupsJoined.push({ groupId: existingGroup.id, added: newMemberIds });
        }

        for (const availabilitySlot of slotsInBucket) {
          await db.Availability.update(availabilitySlot.id, {
            matched_group_id: existingGroup.id,
          });
        }
      } else if (slotsInBucket.length >= 2) {
        // No existing group, and enough people to form a brand new one.
        const memberIds = slotsInBucket.map((s) => s.student_id);

        const newGroup = await db.StudyGroup.create({
          member_ids: memberIds,
          day,
          date,
          slot,
          status: "active",
        });

        for (const availabilitySlot of slotsInBucket) {
          await db.Availability.update(availabilitySlot.id, {
            matched_group_id: newGroup.id,
          });
        }

        groupsCreated.push(newGroup);
        activeGroups.push(newGroup); // so later buckets in this same run see it too
      }
      // else: fewer than 2 people and no existing group -> stays unmatched, nothing to do
    }

    return Response.json({
      success: true,
      groupsCreated: groupsCreated.length,
      groupsJoined: groupsJoined.length,
      groups: groupsCreated,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});