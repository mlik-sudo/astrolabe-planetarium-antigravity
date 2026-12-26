// ============================================================================
// PLANÉTARIUM OPERATIONAL ENGINE (V9 — ORBITA TRUE RUNTIMES + MID-DAY DEPARTURES)
// - True projection end times (42m, 24m, 30m, 25m, 48m) + turnover transition state
// - Mid-day departure with history preservation (`leftAtMin` + `eventLog`)
// - Individual shift trajectory span for Mon Orbite (`getPersonShiftBounds`)
// - Volant circuits, Multiservices (Caisses) threshold, Accueil groupe timeline
// ============================================================================

export function formatTime(minutes) {
  if (minutes == null || Number.isNaN(minutes)) return '—';
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function parseTimeStr(str) {
  if (!str) return null;
  const match = String(str).trim().match(/^(\d{1,2})\s*[hH:]\s*(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function formatCountdown(deltaMin, targetMin) {
  if (deltaMin <= 0) return 'Maintenant';
  const d = Math.round(deltaMin);
  if (d < 60) {
    return `dans ${d} min (à ${formatTime(targetMin)})`;
  }
  const h = Math.floor(d / 60);
  const rem = d % 60;
  const dur = rem > 0 ? `${h} h ${String(rem).padStart(2, '0')}` : `${h} h`;
  return `dans ${dur} (à ${formatTime(targetMin)})`;
}

export function getMontrealNowMinutes() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  const m = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  return (h % 24) * 60 + m;
}

export function shiftLabel(shift) {
  if (shift === 'evening') return 'Soir seul';
  if (shift === 'double') return 'Jour + Soir';
  return 'Jour seul';
}

// Individual shift bounds for true personal trajectory in Mon Orbite
export function getPersonShiftBounds(person, day) {
  if (!day.hasEvening) {
    const end = person.leftAtMin != null ? Math.min(day.endMin, person.leftAtMin) : day.endMin;
    return { start: day.startMin, end: Math.max(day.startMin + 60, end) };
  }
  const baseStart = person.shift === 'evening' ? day.eveCutoffMin : day.startMin;
  const baseEnd = person.shift === 'day' ? day.eveCutoffMin : day.endMin;
  const effEnd = person.leftAtMin != null ? Math.min(baseEnd, person.leftAtMin) : baseEnd;
  return { start: baseStart, end: Math.max(baseStart + 60, effEnd) };
}

export function isStaffAvailableAt(person, min) {
  if (!person.active) return false;
  if (person.leftAtMin != null && min >= person.leftAtMin) return false;
  return true;
}

export function isStaffOnDutyAt(person, day, min) {
  if (!isStaffAvailableAt(person, min)) return false;
  if (!day.hasEvening) {
    return person.shift !== 'evening' && min >= day.startMin && min <= day.endMin;
  }
  if (person.shift === 'double') {
    return min >= day.startMin && min <= day.endMin;
  }
  if (person.shift === 'evening') {
    return min >= day.eveCutoffMin && min <= day.endMin;
  }
  return min >= day.startMin && min < day.eveCutoffMin;
}

export function isStaffInLunchAt(person, min) {
  if (!isStaffAvailableAt(person, min)) return false;
  if (person.lunchStart == null || person.lunchEnd == null) return false;
  return min >= person.lunchStart && min < person.lunchEnd;
}

export function getVisibleOrbits(day) {
  return day.orbits.filter((orbit) => {
    if (!orbit.visible) return false;
    if (!day.hasEvening && orbit.shiftGroup === 'evening') return false;
    const members = day.staff.filter((p) => p.orbitId === orbit.id);
    return members.length > 0;
  });
}

function overlapsLunch(person, start, end) {
  if (!isStaffAvailableAt(person, start)) return false;
  if (person.lunchStart == null || person.lunchEnd == null) return false;
  return start < person.lunchEnd && end > person.lunchStart;
}

// Compute automatic Intérieur ↔ Extérieur duo assignments preserving morning history on mid-day departures!
export function computeShowAssignments(day) {
  const result = { voie_lactee: [], chaos: [] };

  ['voie_lactee', 'chaos'].forEach((theater) => {
    const dayOrbitId = theater === 'voie_lactee' ? 'vl_day' : 'chaos_day';
    const eveOrbitId = theater === 'voie_lactee' ? 'vl_eve' : 'chaos_eve';

    const shows = (day.shows[theater] || []).filter((s) => day.hasEvening || s.time < day.eveCutoffMin);

    shows.forEach((show, idx) => {
      const override = day.showOverrides?.[show.id] || {};
      const effDuration = override.duration != null ? Number(override.duration) : Number(show.duration);
      const showEnd = show.time + effDuration;
      const isEve = day.hasEvening && show.time >= day.eveCutoffMin;
      const availAtShow = day.staff.filter((p) => isStaffAvailableAt(p, show.time));

      const dayDuo = availAtShow.filter((p) => p.orbitId === dayOrbitId && p.shift !== 'evening');
      const doubleCarry = availAtShow.filter((p) => p.orbitId === dayOrbitId && p.shift === 'double');
      const eveOnly = availAtShow.filter((p) => p.orbitId === eveOrbitId);
      const eveDuo = [...doubleCarry, ...eveOnly];
      const duo = isEve ? (eveDuo.length ? eveDuo : dayDuo) : dayDuo;

      let insideId = null;
      let outsideId = null;

      if (duo.length >= 2) {
        const first = duo[idx % duo.length];
        const second = duo[(idx + 1) % duo.length];
        insideId = first.id;
        outsideId = second.id;

        const firstInLunch = overlapsLunch(first, show.time, showEnd);
        const secondInLunch = overlapsLunch(second, show.time, showEnd);
        if (firstInLunch && !secondInLunch) {
          insideId = second.id;
          outsideId = first.coveredBy && availAtShow.some((p) => p.id === first.coveredBy) ? first.coveredBy : null;
        } else if (secondInLunch && !firstInLunch) {
          outsideId = second.coveredBy && availAtShow.some((p) => p.id === second.coveredBy) ? second.coveredBy : null;
        }
      } else if (duo.length === 1) {
        const only = duo[0];
        if (overlapsLunch(only, show.time, showEnd)) {
          insideId = only.coveredBy && availAtShow.some((p) => p.id === only.coveredBy) ? only.coveredBy : null;
        } else {
          insideId = only.id;
        }
        outsideId = null;
      }

      // Honor explicit per-show inside assignment extracted from the official Planétarium sheet!
      if (show.assignedInsideId && availAtShow.some((p) => p.id === show.assignedInsideId)) {
        insideId = show.assignedInsideId;
        const otherPartner = duo.find((p) => p.id !== insideId && !overlapsLunch(p, show.time, showEnd));
        if (otherPartner) outsideId = otherPartner.id;
        else if (outsideId === insideId) outsideId = null;
      }

      if (override.insideId !== undefined) insideId = override.insideId || null;
      if (override.outsideId !== undefined) outsideId = override.outsideId || null;
      const groupSize = override.groupSize !== undefined ? Number(override.groupSize) : Number(show.groupSize || 0);

      const insideAvail = insideId ? availAtShow.some((p) => p.id === insideId) : false;
      const outsideAvail = outsideId ? availAtShow.some((p) => p.id === outsideId) : false;

      const totalDayDuo = day.staff.filter((p) => p.active && p.orbitId === dayOrbitId && p.shift !== 'evening').length;
      const expectedDuoSize = isEve ? Math.max(eveDuo.length, 2) : Math.min(2, totalDayDuo);

      result[theater].push({
        ...show,
        duration: effDuration,
        endTime: showEnd,
        theater,
        isEveningShow: isEve,
        groupSize,
        insideId: insideAvail ? insideId : null,
        outsideId: outsideAvail ? outsideId : null,
        missingInside: !insideAvail,
        missingOutside: expectedDuoSize >= 2 && !outsideAvail
      });
    });
  });

  return result;
}

export function computeSyzygies(assignments) {
  const syzygies = [];
  assignments.voie_lactee.forEach((vl) => {
    const match = assignments.chaos.find((ch) => Math.abs(ch.time - vl.time) <= 5);
    if (match) syzygies.push({ time: vl.time, vl, chaos: match });
  });
  return syzygies;
}

export function computeVolantCircuits(day) {
  const circuits = new Map();
  const byId = new Map(day.staff.map((p) => [p.id, p]));
  const orbitById = new Map(day.orbits.map((o) => [o.id, o]));

  day.staff.forEach((person) => {
    if (!person.coveredBy || person.lunchStart == null || person.lunchEnd == null) return;
    if (!isStaffAvailableAt(person, person.lunchStart)) return;
    const volant = byId.get(person.coveredBy);
    if (!volant) return;
    if (!circuits.has(volant.id)) circuits.set(volant.id, []);
    circuits.get(volant.id).push({
      targetId: person.id,
      targetName: person.name,
      orbitName: orbitById.get(person.orbitId)?.shortName || 'Poste',
      start: person.lunchStart,
      end: person.lunchEnd,
      volantAbsent: !isStaffAvailableAt(volant, person.lunchStart)
    });
  });

  circuits.forEach((list) => list.sort((a, b) => a.start - b.start));
  return circuits;
}

export function computeGroupTimeline(assignments) {
  const items = [];
  ['voie_lactee', 'chaos'].forEach((theater) => {
    assignments[theater].forEach((show) => {
      if (show.groupSize > 0) {
        items.push({
          showId: show.id,
          theater,
          theaterLabel: theater === 'voie_lactee' ? 'Voie lactée' : 'Chaos',
          title: show.title,
          lang: show.lang,
          arrivalTime: show.time - 15,
          showTime: show.time,
          endTime: show.endTime,
          groupSize: show.groupSize
        });
      }
    });
  });
  return items.sort((a, b) => a.arrivalTime - b.arrivalTime);
}

export function computeConflicts(day, assignments, volantCircuits) {
  const conflicts = [];
  const byId = new Map(day.staff.map((p) => [p.id, p]));
  const orbitById = new Map(day.orbits.map((o) => [o.id, o]));

  // 1. Theater dome overlaps, lunch overlaps & uncovered Inside/Outside
  ['voie_lactee', 'chaos'].forEach((theater) => {
    const tName = theater === 'voie_lactee' ? 'Voie lactée' : 'Chaos';
    const tShows = [...assignments[theater]].sort((a, b) => a.time - b.time);
    for (let i = 0; i < tShows.length - 1; i++) {
      if (tShows[i].endTime > tShows[i + 1].time) {
        conflicts.push({
          type: 'dome_overlap',
          severity: 'danger',
          title: `Chevauchement dôme · ${tName}`,
          detail: `${formatTime(tShows[i].time)}–${formatTime(tShows[i].endTime)} (${tShows[i].title}) dépasse sur ${formatTime(tShows[i + 1].time)} (${tShows[i + 1].title}).`
        });
      }
    }

    tShows.forEach((show) => {
      [
        { pid: show.insideId, role: 'Intérieur' },
        { pid: show.outsideId, role: 'Extérieur' }
      ].forEach(({ pid, role }) => {
        if (!pid) return;
        const p = byId.get(pid);
        if (!p || p.lunchStart == null || p.lunchEnd == null) return;
        if (show.time < p.lunchEnd && show.endTime > p.lunchStart) {
          conflicts.push({
            type: 'lunch_show',
            severity: 'warn',
            personId: p.id,
            title: `${p.name} · chevauchement dîner / ${tName}`,
            detail: `Séance ${formatTime(show.time)}–${formatTime(show.endTime)} (${role}) croise sa pause ${formatTime(p.lunchStart)}–${formatTime(p.lunchEnd)}.`
          });
        }
      });

      if (show.missingInside) {
        conflicts.push({
          type: 'uncovered_show',
          severity: 'danger',
          showId: show.id,
          theater,
          time: show.time,
          title: `${tName} ${formatTime(show.time)}–${formatTime(show.endTime)} · Intérieur à couvrir`,
          detail: `${show.title} (${show.lang}) n’a aucun préposé disponible à l’intérieur.`
        });
      }
      if (show.missingOutside && !show.missingInside) {
        // Flag missing Outside when a theater teammate departed early or is absent (excluding normal short pauses already staggered)
        const departedInOrbit = day.staff.some(
          (p) => (p.orbitId === (theater === 'voie_lactee' ? 'vl_day' : 'chaos_day')) && (!p.active || (p.leftAtMin != null && show.time >= p.leftAtMin))
        );
        if (departedInOrbit) {
          conflicts.push({
            type: 'uncovered_outside',
            severity: 'warn',
            showId: show.id,
            theater,
            time: show.time,
            title: `${tName} ${formatTime(show.time)}–${formatTime(show.endTime)} · Extérieur à couvrir`,
            detail: `Suite à une absence/départ, aucun binôme n’est assigné à l’extérieur.`
          });
        }
      }
    });
  });

  // 1b. Cross-dome double-booking check (same person assigned to VL & Chaos simultaneously)
  assignments.voie_lactee.forEach((vl) => {
    const vlIds = [vl.insideId, vl.outsideId].filter(Boolean);
    assignments.chaos.forEach((ch) => {
      if (vl.time < ch.endTime && vl.endTime > ch.time) {
        [ch.insideId, ch.outsideId].filter(Boolean).forEach((pid) => {
          if (vlIds.includes(pid)) {
            const p = byId.get(pid);
            conflicts.push({
              type: 'cross_dome',
              severity: 'danger',
              personId: pid,
              title: `Double affectation · ${p?.name || pid}`,
              detail: `Assigné simultanément à Voie lactée (${formatTime(vl.time)}) et Chaos (${formatTime(ch.time)}).`
            });
          }
        });
      }
    });
  });

  // 2. Volant coverage overlaps, self-lunch & absence/mid-day departure
  volantCircuits.forEach((items, volantId) => {
    const volant = byId.get(volantId);
    if (!volant) return;
    const uncoveredByDep = items.filter((i) => i.volantAbsent);
    if (uncoveredByDep.length > 0) {
      conflicts.push({
        type: 'volant_absent',
        severity: 'danger',
        personId: volant.id,
        title: `Volant indisponible · ${volant.name}`,
        detail: `${uncoveredByDep.length} relève(s) à réattribuer (${uncoveredByDep.map((i) => `${i.targetName} ${formatTime(i.start)}`).join(', ')}).`
      });
    }
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      if (a.volantAbsent) continue;
      if (volant.lunchStart != null && volant.lunchEnd != null) {
        if (a.start < volant.lunchEnd && a.end > volant.lunchStart) {
          conflicts.push({
            type: 'volant_self_lunch',
            severity: 'warn',
            personId: volant.id,
            title: `${volant.name} · relève pendant son propre dîner`,
            detail: `Couvre ${a.targetName} (${formatTime(a.start)}–${formatTime(a.end)}) pendant sa pause ${formatTime(volant.lunchStart)}–${formatTime(volant.lunchEnd)}.`
          });
        }
      }
      for (let j = i + 1; j < items.length; j++) {
        const b = items[j];
        if (b.volantAbsent) continue;
        if (a.start < b.end && a.end > b.start) {
          conflicts.push({
            type: 'volant_overlap',
            severity: 'danger',
            personId: volant.id,
            title: `Conflit volant · ${volant.name}`,
            detail: `Doit couvrir ${a.targetName} (${a.orbitName} ${formatTime(a.start)}–${formatTime(a.end)}) et ${b.targetName} (${b.orbitName} ${formatTime(b.start)}–${formatTime(b.end)}) en même temps.`
          });
        }
      }
    }
  });

  // 3. Expo & Info lunches without volant coverage (respecting leftAtMin)
  const activeVolants = day.staff.filter((p) => p.active && p.leftAtMin == null && orbitById.get(p.orbitId)?.kind === 'volant');
  if (activeVolants.length > 0) {
    day.staff.forEach((p) => {
      const orb = orbitById.get(p.orbitId);
      if (p.active && orb && (orb.id === 'expo' || orb.id === 'info') && p.lunchStart != null && isStaffAvailableAt(p, p.lunchStart) && !p.coveredBy) {
        conflicts.push({
          type: 'unassigned_volant',
          severity: 'info',
          personId: p.id,
          title: `${p.name} (${orb.shortName}) · pause sans volant`,
          detail: `Dîner ${formatTime(p.lunchStart)}–${formatTime(p.lunchEnd)} sans volant assigné.`
        });
      }
    });
  }

  // 4. Multiservices (Caisses) minimum open coverage check (respecting leftAtMin)
  const cashiers = day.staff.filter((p) => p.active && orbitById.get(p.orbitId)?.kind === 'cashier');
  if (cashiers.length >= 2) {
    const threshold = Math.min(day.minOpenCashiers || 2, cashiers.length - 1);
    const checkPoints = new Set();
    cashiers.forEach((c) => {
      if (c.lunchStart != null && isStaffAvailableAt(c, c.lunchStart)) checkPoints.add(c.lunchStart);
      if (c.leftAtMin != null) checkPoints.add(c.leftAtMin);
    });
    checkPoints.forEach((t) => {
      const openNow = cashiers.filter((c) => isStaffOnDutyAt(c, day, t) && !isStaffInLunchAt(c, t));
      if (openNow.length < threshold) {
        conflicts.push({
          type: 'cashier_low',
          severity: 'warn',
          time: t,
          title: `Caisses (Multiservices) · seulement ${openNow.length} ouverte(s) à ${formatTime(t)}`,
          detail: `Couverture caisses sous le seuil souhaité (${threshold}) à ${formatTime(t)}.`
        });
      }
    });
  }

  // 5. Absences & mid-day departures
  day.staff.forEach((p) => {
    const orb = orbitById.get(p.orbitId);
    if (!p.active || p.leftAtMin != null) {
      const suggestions = day.staff
        .filter((cand) => cand.active && cand.leftAtMin == null && cand.id !== p.id && (orbitById.get(cand.orbitId)?.kind === 'volant' || cand.orbitId === p.orbitId))
        .slice(0, 3);
      conflicts.push({
        type: p.leftAtMin != null ? 'midday_departure' : 'staff_absent',
        severity: 'danger',
        personId: p.id,
        suggestions: suggestions.map((s) => ({ id: s.id, name: s.name })),
        title: p.leftAtMin != null
          ? `Départ anticipé · ${p.name} dès ${formatTime(p.leftAtMin)} (${orb?.shortName || 'Poste'})`
          : `Absence · ${p.name} (${orb?.shortName || 'Poste'})`,
        detail: p.leftAtMin != null
          ? `Historique matin conservé avant ${formatTime(p.leftAtMin)}. Remplaçants suggérés : ${suggestions.map((s) => s.name).join(', ') || 'Aucun'}.`
          : suggestions.length
          ? `Poste à couvrir. Remplaçants suggérés : ${suggestions.map((s) => s.name).join(', ')}.`
          : `Poste à couvrir — réaffectez un collègue dans le Tableau de bord.`
      });
    }
  });

  return conflicts;
}

// Get live operational snapshot for a single person at minute `nowMin`
export function getPersonStatusAt(person, day, nowMin, assignments, volantCircuits, groupTimeline) {
  const orbit = day.orbits.find((o) => o.id === person.orbitId);
  if (!person.active) {
    return {
      state: 'absent',
      label: 'Absent (imprévu)',
      badgeClass: 'danger',
      detail: 'Marqué absent dans le Tableau de bord',
      shiftWindow: 'Absent aujourd’hui',
      nextEvent: null,
      shows: [],
      partner: null,
      reliefs: []
    };
  }

  if (person.leftAtMin != null && nowMin >= person.leftAtMin) {
    return {
      state: 'departed',
      label: `Parti à ${formatTime(person.leftAtMin)}`,
      badgeClass: 'danger',
      detail: `Départ anticipé enregistré à ${formatTime(person.leftAtMin)} (matin conservé)`,
      shiftWindow: `Présent de l’ouverture jusqu’à ${formatTime(person.leftAtMin)}`,
      nextEvent: null,
      shows: [...assignments.voie_lactee, ...assignments.chaos]
        .filter((s) => s.insideId === person.id || s.outsideId === person.id)
        .sort((a, b) => a.time - b.time)
        .map((s) => ({
          ...s,
          roleInShow: s.insideId === person.id ? 'Intérieur' : 'Extérieur',
          partnerId: s.insideId === person.id ? s.outsideId : s.insideId
        })),
      partner: null,
      reliefs: (volantCircuits.get(person.id) || []).filter((r) => !r.volantAbsent && r.start < person.leftAtMin)
    };
  }

  const onDuty = isStaffOnDutyAt(person, day, nowMin);
  const inLunch = onDuty && isStaffInLunchAt(person, nowMin);
  const allShows = [...assignments.voie_lactee, ...assignments.chaos]
    .filter((s) => s.insideId === person.id || s.outsideId === person.id)
    .sort((a, b) => a.time - b.time)
    .map((s) => ({
      ...s,
      roleInShow: s.insideId === person.id ? 'Intérieur' : 'Extérieur',
      partnerId: s.insideId === person.id ? s.outsideId : s.insideId
    }));

  const currentShow = allShows.find((s) => nowMin >= s.time && nowMin < s.endTime);
  const nextShow = allShows.find((s) => s.time > nowMin);

  const partner = day.staff.find(
    (p) => isStaffAvailableAt(p, nowMin) && p.id !== person.id && p.orbitId === person.orbitId && orbit?.kind === 'theater'
  ) || null;

  const reliefs = (volantCircuits.get(person.id) || []).filter((r) => !r.volantAbsent);
  const activeRelief = reliefs.find((r) => nowMin >= r.start && nowMin < r.end);
  const nextRelief = reliefs.find((r) => r.start > nowMin);

  const nextGroup = orbit?.kind === 'group' ? groupTimeline.find((g) => g.arrivalTime >= nowMin) : null;

  let state = 'on_duty';
  let label = 'En poste';
  let badgeClass = 'ok';
  let detail = orbit?.name || 'Poste';

  // Keep host active if currently finishing a show that runs slightly past 17:00 (e.g. vl-1630 -> 17:12)
  if (!onDuty && !currentShow) {
    if (person.shift === 'evening' && nowMin < day.eveCutoffMin) {
      state = 'waiting_evening';
      label = `Relève soir · ${formatTime(day.eveCutoffMin)}`;
      badgeClass = 'muted';
      detail = `Équipe du soir en attente (prise de poste vers ${formatTime(day.eveCutoffMin)})`;
    } else if (nowMin < day.startMin) {
      state = 'before_open';
      label = 'Avant ouverture';
      badgeClass = 'muted';
      detail = `Ouverture à ${formatTime(day.startMin)}`;
    } else {
      state = 'off_duty';
      label = 'Fin de quart';
      badgeClass = 'muted';
      detail = day.hasEvening && person.shift === 'day' ? `Relève passée vers ${formatTime(day.eveCutoffMin)}` : 'Journée terminée';
    }
  } else if (inLunch) {
    state = 'lunch';
    label = `En éclipse (dîner)`;
    badgeClass = 'eclipse';
    const coverPerson = person.coveredBy ? day.staff.find((p) => p.id === person.coveredBy && isStaffAvailableAt(p, nowMin)) : null;
    detail = coverPerson
      ? `Pause ${formatTime(person.lunchStart)}–${formatTime(person.lunchEnd)} · Remplacé par ${coverPerson.name}`
      : `Pause ${formatTime(person.lunchStart)}–${formatTime(person.lunchEnd)}`;
  } else if (currentShow) {
    state = 'in_show';
    const tName = currentShow.theater === 'voie_lactee' ? 'Voie lactée' : 'Chaos';
    label = `${tName} · ${currentShow.roleInShow}`;
    badgeClass = currentShow.roleInShow === 'Intérieur' ? 'inside' : 'outside';
    detail = `${currentShow.title} (${currentShow.lang}) · ${formatTime(currentShow.time)}–${formatTime(currentShow.endTime)} (${currentShow.duration} min)`;
  } else if (activeRelief) {
    state = 'covering';
    label = `Relève · ${activeRelief.orbitName}`;
    badgeClass = 'volant';
    detail = `Remplace ${activeRelief.targetName} (${formatTime(activeRelief.start)}–${formatTime(activeRelief.end)})`;
  } else if (orbit?.kind === 'theater' && nextShow && nextShow.time - nowMin <= 15) {
    state = 'turnover';
    label = `Préparation / entrée (15 min)`;
    badgeClass = 'ok';
    detail = `Entrée du public · ${nextShow.title} (${formatTime(nextShow.time)} · ${nextShow.roleInShow})`;
  }

  let nextEvent = null;
  const candidates = [];
  if (nextShow) {
    const tName = nextShow.theater === 'voie_lactee' ? 'Voie lactée' : 'Chaos';
    const pObj = nextShow.partnerId ? day.staff.find((p) => p.id === nextShow.partnerId) : null;
    const partnerTxt = pObj ? ` (avec ${pObj.name} ${nextShow.roleInShow === 'Intérieur' ? 'à l’extérieur' : 'à l’intérieur'})` : '';
    candidates.push({
      time: nextShow.time,
      text: `${tName} · ${nextShow.title} (${nextShow.duration}m) — ${nextShow.roleInShow}${partnerTxt}`
    });
  }
  if (nextRelief) {
    candidates.push({
      time: nextRelief.start,
      text: `Relève ${nextRelief.orbitName} (${nextRelief.targetName})`
    });
  }
  if (nextGroup) {
    candidates.push({
      time: nextGroup.arrivalTime,
      text: `Accueil groupe ★${nextGroup.groupSize} → ${nextGroup.theaterLabel} ${formatTime(nextGroup.showTime)}`
    });
  }
  if (person.lunchStart != null && person.lunchStart > nowMin && onDuty) {
    candidates.push({
      time: person.lunchStart,
      text: `Pause-dîner (${formatTime(person.lunchStart)}–${formatTime(person.lunchEnd)})`
    });
  }
  candidates.sort((a, b) => a.time - b.time);
  if (candidates.length) {
    nextEvent = {
      ...candidates[0],
      countdown: formatCountdown(candidates[0].time - nowMin, candidates[0].time)
    };
  }

  const shiftWindow = !day.hasEvening
    ? `Dès l’ouverture, jusque vers ${formatTime(person.leftAtMin || day.endMin)} (fermeture 17 h)`
    : person.shift === 'double'
    ? `Double quart · De l’ouverture jusqu’à la fermeture (${formatTime(person.leftAtMin || day.endMin)})`
    : person.shift === 'evening'
    ? `Équipe du soir · Relève vers ${formatTime(day.eveCutoffMin)} jusqu’à ${formatTime(person.leftAtMin || day.endMin)}`
    : `Dès l’ouverture, jusque vers ${formatTime(person.leftAtMin || day.eveCutoffMin)}`;

  return {
    state,
    label,
    badgeClass,
    detail,
    shiftWindow,
    nextEvent,
    currentShow,
    shows: allShows,
    partner,
    reliefs
  };
}

// Generate concise personal daily briefing text for sharing/copying in Mon Orbite
export function generatePersonalBriefing(person, day, assignments, volantCircuits, groupTimeline) {
  const orbit = day.orbits.find((o) => o.id === person.orbitId);
  const byId = new Map(day.staff.map((p) => [p.id, p]));
  const st = getPersonStatusAt(person, day, day.startMin, assignments, volantCircuits, groupTimeline);
  const lines = [
    `🪐 MON ORBITE · ${person.name} — ${day.dateLabel}`,
    `Poste : ${orbit?.name || 'Poste'} (${shiftLabel(person.shift)})${person.leftAtMin != null ? ` · Départ anticipé ${formatTime(person.leftAtMin)}` : ''}`,
    `Pause-dîner : ${person.lunchStart != null ? `${formatTime(person.lunchStart)}–${formatTime(person.lunchEnd)}${person.coveredBy ? ` (couvert par ${byId.get(person.coveredBy)?.name || ''})` : ''}` : 'Non précisée'}`
  ];
  if (st.shows.length) {
    lines.push('Séances :');
    st.shows.forEach((s) => {
      const role = s.roleInShow === 'Intérieur' ? '[I]' : '[E]';
      lines.push(`  • ${formatTime(s.time)}–${formatTime(s.endTime)} ${role} ${s.title} (${s.lang})${s.groupSize ? ` ★${s.groupSize}` : ''}`);
    });
  }
  if (st.reliefs.length) {
    lines.push('Circuit de relèves Volant :');
    st.reliefs.forEach((r) => lines.push(`  • ${formatTime(r.start)}–${formatTime(r.end)} ⇄ ${r.orbitName} (${r.targetName})`));
  }
  if (orbit?.kind === 'group' && groupTimeline.length) {
    lines.push('Groupes attendus (-15 min) :');
    groupTimeline.forEach((g) => lines.push(`  • ${formatTime(g.arrivalTime)} ★${g.groupSize} → ${g.theaterLabel} ${formatTime(g.showTime)}`));
  }
  return lines.join('\n');
}
