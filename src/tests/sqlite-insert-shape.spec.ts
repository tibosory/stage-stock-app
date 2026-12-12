import assert from 'node:assert/strict';
import { describeInsertMismatch } from '../lib/sqliteInsertShape';

function test_ok_named_insert() {
  assert.equal(
    describeInsertMismatch(
      'INSERT INTO ap_spaces (id,venue_id,name,type,capacity,description,control_points_json,capi_espace_ref_id,updated_at,synced) VALUES (?,?,?,?,?,?,?,?,?,1)',
    ),
    null,
  );
}

function test_detects_9_values_for_10_columns() {
  const msg = describeInsertMismatch(
    'INSERT INTO ap_spaces (id,venue_id,name,type,capacity,description,control_points_json,capi_espace_ref_id,updated_at,synced) VALUES (?,?,?,?,?,?,?,?,1)',
  );
  assert.equal(msg, 'Table ap_spaces : 9 valeurs pour 10 colonnes');
}

function test_or_replace() {
  assert.equal(
    describeInsertMismatch(
      'INSERT OR REPLACE INTO ap_capi_contact_refs (id, kind, nom, role, organisation, telephone, email, capi_ref, statut, a_photo, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    ),
    null,
  );
}

function test_patched_accueil_pro_sql() {
  const sqls = [
    'INSERT INTO ap_venues (id,name,address,cp,city,phone,email,erp_type,erp_category,capacity, fire_notes,safety_rules,plan_local_uri,plan_filename,plan_storage_path,capi_lieu_ref_id,created_at,updated_at,synced) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)',
    'INSERT INTO ap_organization_contacts (id,organization_id,name,role,phone,email,is_primary,capi_contact_ref_id,capi_contact_kind,updated_at,synced) VALUES (?,?,?,?,?,?,?,?,?,?,1)',
    'INSERT INTO ap_events (id,venue_id,organization_id,name,type,organisateur,date_debut,date_fin,heure_debut,heure_fin, participants,description,status,spaces_mode,selected_space_ids_json,space_id,capi_spectacle_ref_id,capi_lieu_ref_id,created_at,updated_at,synced) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)',
    'INSERT INTO ap_team_members (id,venue_id,name,first_name,last_name,address,role,mission,phone,email,kind,organization_id,role_permanent,notes,photo_uri,photo_storage_path,capi_contact_ref_id,capi_contact_kind,updated_at,synced) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)',
    'INSERT OR REPLACE INTO ap_capi_spectacle_refs (id, titre, compagnie, categorie_code, categorie_libelle, salle_id, salle_nom, capi_lieu_ref_id, date_debut, date_fin, capi_ref, etat_des_lieux_actif, espaces_occupes_json, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    'INSERT OR REPLACE INTO ap_capi_reunion_refs (id, capi_ref, titre, date_heure, date_key, heure, duree_minutes, lieu, statut, tableau_nom, spectacle_titre, participants_json, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    'INSERT OR REPLACE INTO ap_capi_tache_refs (id, capi_ref, titre, tableau_nom, liste_nom, priorite, date_echeance, date_debut, concerne_json, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
  ];
  for (const sql of sqls) {
    assert.equal(describeInsertMismatch(sql), null, sql.slice(0, 80));
  }
}

console.log('sqlite-insert-shape.spec.ts');
test_ok_named_insert();
console.log('  ✓ 10 colonnes / 10 valeurs');
test_detects_9_values_for_10_columns();
console.log('  ✓ détecte 9 valeurs pour 10 colonnes');
test_or_replace();
console.log('  ✓ INSERT OR REPLACE contacts 12/12');
test_patched_accueil_pro_sql();
console.log('  ✓ INSERT Accueil Pro / catalogues alignés');
console.log('OK');
