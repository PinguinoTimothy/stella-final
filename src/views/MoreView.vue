<script setup lang="ts">
import { useAppStore } from '../stores/app';
import { useCloudStore } from '../stores/cloud';
import { nextTick } from 'vue';

const app = useAppStore();
const cloud = useCloudStore();

async function restore(index: number) {
  const ok = await app.ask({
    title: '¿Restaurar esta copia?',
    msg: 'La copia actual de este dispositivo se guarda antes como copia de seguridad.',
    ok: 'Restaurar',
    danger: true,
  });
  if (ok) cloud.restoreBackup(index);
}

function openTab(
  tab:
    | 'party'
    | 'setup'
    | 'magicCatalog'
    | 'equipmentCatalog'
    | 'maps'
    | 'skills'
    | 'sheets'
    | 'umr'
    | 'grapple'
    | 'conditions'
    | 'history'
    | 'monsters'
    | 'feats'
    | 'rules'
    | 'slayer'
    | 'creator',
) {
  if (app.viewer && tab === 'setup') return;
  app.ui.tab = tab;
  nextTick(() => window.scrollTo(0, 0));
}
</script>

<template>
  <h2 class="pg">Mas</h2>

  <details v-if="app.mode === 'dev'" class="panel fold" data-k="share">
    <summary>Cloud save</summary>

    <div class="grid">
      <template v-if="cloud.session">
        <p class="mute" style="margin: 0">
          Signed in as <b>{{ cloud.session.email }}</b
          >. Changes are saved to your database automatically; this device keeps a copy for offline use.
        </p>

        <div class="mute" role="status">
          {{ cloud.status }}
        </div>

        <p class="mute" style="margin: 0">
          Si otro dispositivo guardó antes, tus cambios se fusionan con los del servidor. Si ambos cambiaron el mismo
          campo, se conserva tu versión y el valor del servidor queda en las copias de seguridad de abajo.
        </p>

        <button class="cast" @click="cloud.sync()">Sync now</button>

        <button class="danger" @click="cloud.signOut()">Sign out</button>
      </template>

      <details v-if="cloud.backups.length" class="fold" data-k="backups">
        <summary>Copias de seguridad de este dispositivo ({{ cloud.backups.length }})</summary>
        <div class="grid">
          <p class="mute" style="margin: 0">
            Se guardan antes de fusionar con el servidor y antes de restaurar. Se conservan las tres más recientes.
          </p>
          <div v-for="(b, i) in cloud.backups" :key="b.at + i" class="panel flat">
            <div class="row">
              <b>{{ new Date(b.at).toLocaleString() }}</b>
            </div>
            <p v-if="b.conflicts && b.conflicts.length" class="mute" style="margin: 0">
              Valores del servidor que no se conservaron:
              {{ b.conflicts.slice(0, 5).map(c => c.table + '.' + c.field).join(', ') }}
              <span v-if="b.conflicts.length > 5">y {{ b.conflicts.length - 5 }} más</span>
            </p>
            <button class="cast" @click="restore(i)">Restaurar esta copia</button>
          </div>
        </div>
      </details>
    </div>
  </details>

  <template v-if="!app.viewer">
    <button v-if="app.mode !== 'player'" class="more-row setup-link" @click="openTab('setup')">
      <span>
        <b>Setup</b>
      </span>
      <span aria-hidden="true">›</span>
    </button>
  </template>

  <button class="more-row setup-link" @click="openTab('party')">
    <span>
      <b>Party</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button v-if="!app.viewer" class="more-row setup-link" @click="openTab('maps')">
    <span>
      <b>Aventuras</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('monsters')">
    <span>
      <b>Bestiario</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('magicCatalog')">
    <span>
      <b>Objetos magicos</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('equipmentCatalog')">
    <span>
      <b>Objetos mundanos</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('rules')">
    <span>
      <b>AOO y Concentracion</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('sheets')">
    <span>
      <b>Character sheets</b>
    </span>
    <i>›</i>
  </button>

  <button class="more-row setup-link" @click="openTab('skills')">
    <span>
      <b>Skills</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('umr')">
    <span>
      <b>Universal Monster Rules</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('grapple')">
    <span>
      <b>Grapple</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('conditions')">
    <span>
      <b>Condiciones</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('feats')">
    <span>
      <b>Feats</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('slayer')">
    <span>
      <b>Slayer calculator</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>

  <button class="more-row setup-link" @click="openTab('history')">
    <span>
      <b>Historico</b>
    </span>
    <span aria-hidden="true">›</span>
  </button>
</template>
