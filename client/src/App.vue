<template>
  <div class="app-shell">
    <a href="#main-content" class="skip-link">{{ t('nav.skipToContent') }}</a>

    <AppSidebar
      :nav-items="navItems"
      :collapsed="collapsed"
      :mobile-open="mobileOpen"
      :aria-label="t('nav.mainNavigation')"
      :collapse-label="t('nav.collapseSidebar')"
      :expand-label="t('nav.expandSidebar')"
      @toggle-collapse="toggleCollapse"
      @close="closeMobile"
    >
      <template #brand>
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z M3.3 7.5L12 12.5l8.7-5 M12 22V12.5" /></svg>
        </span>
        <span class="brand-text">
          <span class="brand-name">{{ t('nav.companyName') }}</span>
          <span class="brand-subtitle">{{ t('nav.subtitle') }}</span>
        </span>
      </template>
    </AppSidebar>

    <div class="app-main">
      <header class="topbar">
        <div class="topbar__inner">
          <button
            ref="menuButton"
            type="button"
            class="menu-button"
            :aria-label="t('nav.openMenu')"
            :aria-expanded="mobileOpen"
            aria-controls="app-sidebar"
            @click="openMobile"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16 M4 12h16 M4 18h16" /></svg>
          </button>
          <span class="topbar__brand">{{ t('nav.companyName') }}</span>
          <div class="topbar__actions">
            <LanguageSwitcher />
            <ProfileMenu
              @show-profile-details="showProfileDetails = true"
              @show-tasks="showTasks = true"
            />
          </div>
        </div>
      </header>

      <FilterBar />

      <main id="main-content" class="main-content" tabindex="-1">
        <router-view />
      </main>
    </div>

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      @close="showTasks = false"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />
  </div>
</template>

<script>
import { ref, onMounted, computed, watch, nextTick } from 'vue'
import { api } from './api'
import { useAuth } from './composables/useAuth'
import { useI18n } from './composables/useI18n'
import FilterBar from './components/FilterBar.vue'
import ProfileMenu from './components/ProfileMenu.vue'
import ProfileDetailsModal from './components/ProfileDetailsModal.vue'
import TasksModal from './components/TasksModal.vue'
import LanguageSwitcher from './components/LanguageSwitcher.vue'
import AppSidebar from './components/AppSidebar.vue'
import { useSidebar } from './composables/useSidebar'

export default {
  name: 'App',
  components: {
    FilterBar,
    ProfileMenu,
    ProfileDetailsModal,
    TasksModal,
    LanguageSwitcher,
    AppSidebar
  },
  setup() {
    const { currentUser } = useAuth()
    const { t } = useI18n()
    const showProfileDetails = ref(false)
    const showTasks = ref(false)
    const apiTasks = ref([])
    const menuButton = ref(null)

    // Sidebar: full / icons-only / drawer state lives in useSidebar
    const { collapsed, mobileOpen, toggleCollapse, openMobile, closeMobile } = useSidebar()

    // Single source of truth for navigation. Icons are 24x24 stroke paths.
    const navItems = computed(() => [
      { to: '/', label: t('nav.overview'), icon: 'M4 4h6v7H4z M14 4h6v4h-6z M14 12h6v8h-6z M4 15h6v5H4z' },
      { to: '/inventory', label: t('nav.inventory'), icon: 'M21 8l-9-5-9 5v8l9 5 9-5V8z M3.3 7.5L12 12.5l8.7-5 M12 22V12.5' },
      { to: '/orders', label: t('nav.orders'), icon: 'M9 4h6a1 1 0 011 1v1H8V5a1 1 0 011-1z M8 6H6a2 2 0 00-2 2v11a2 2 0 002 2h12a2 2 0 002-2V8a2 2 0 00-2-2h-2 M9 12h6 M9 16h4' },
      { to: '/spending', label: t('nav.finance'), icon: 'M3 6h18a1 1 0 011 1v10a1 1 0 01-1 1H3a1 1 0 01-1-1V7a1 1 0 011-1z M2 10h20 M6 15h4' },
      { to: '/demand', label: t('nav.demandForecast'), icon: 'M3 17l6-6 4 4 8-8 M15 7h6v6' },
      { to: '/reports', label: t('nav.reports'), icon: 'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z M14 3v5h5 M9 17v-3 M12 17v-5 M15 17v-2' }
    ])

    // Return focus to the menu button when the drawer closes
    watch(mobileOpen, async (open, wasOpen) => {
      if (wasOpen && !open) {
        await nextTick()
        menuButton.value?.focus()
      }
    })

    // Merge mock tasks from currentUser with API tasks
    const tasks = computed(() => {
      return [...currentUser.value.tasks, ...apiTasks.value]
    })

    const loadTasks = async () => {
      try {
        apiTasks.value = await api.getTasks()
      } catch (err) {
        console.error('Failed to load tasks:', err)
      }
    }

    const addTask = async (taskData) => {
      try {
        const newTask = await api.createTask(taskData)
        // Add new task to the beginning of the array
        apiTasks.value.unshift(newTask)
      } catch (err) {
        console.error('Failed to add task:', err)
      }
    }

    const deleteTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const isMockTask = currentUser.value.tasks.some(t => t.id === taskId)

        if (isMockTask) {
          // Remove from mock tasks
          const index = currentUser.value.tasks.findIndex(t => t.id === taskId)
          if (index !== -1) {
            currentUser.value.tasks.splice(index, 1)
          }
        } else {
          // Remove from API tasks
          await api.deleteTask(taskId)
          apiTasks.value = apiTasks.value.filter(t => t.id !== taskId)
        }
      } catch (err) {
        console.error('Failed to delete task:', err)
      }
    }

    const toggleTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const mockTask = currentUser.value.tasks.find(t => t.id === taskId)

        if (mockTask) {
          // Toggle mock task status
          mockTask.status = mockTask.status === 'pending' ? 'completed' : 'pending'
        } else {
          // Toggle API task
          const updatedTask = await api.toggleTask(taskId)
          const index = apiTasks.value.findIndex(t => t.id === taskId)
          if (index !== -1) {
            apiTasks.value[index] = updatedTask
          }
        }
      } catch (err) {
        console.error('Failed to toggle task:', err)
      }
    }

    onMounted(loadTasks)

    return {
      t,
      menuButton,
      collapsed,
      mobileOpen,
      toggleCollapse,
      openMobile,
      closeMobile,
      navItems,
      showProfileDetails,
      showTasks,
      tasks,
      addTask,
      deleteTask,
      toggleTask
    }
  }
}
</script>
<style>
/* ==========================================================================
   Design tokens (SaaS shell). Every spacing, radius, shadow, color and font
   size used by the app should reference one of these.
   ========================================================================== */
:root {
  /* Spacing: 4px base */
  --space-1: 4px;
  --space-1-5: 6px;
  --space-2: 8px;
  --space-2-5: 10px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;

  /* Radius / elevation */
  --radius-xs: 4px;
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 999px;
  --shadow-sm: 0 1px 2px rgb(15 23 42 / 0.06);
  --shadow-md: 0 4px 12px rgb(15 23 42 / 0.08);
  --shadow-lg: 0 12px 32px rgb(15 23 42 / 0.16);
  --backdrop: rgb(15 23 42 / 0.5);

  /* Color: neutral surfaces (seeded from the existing slate palette) */
  --color-bg: #f8fafc;
  --color-bg-muted: #f1f5f9;
  --color-surface: #ffffff;
  --color-border: #e2e8f0;
  --color-border-strong: #cbd5e1;
  --color-heading: #0f172a;
  --color-text: #1e293b;
  --color-text-strong: #334155;
  --color-text-secondary: #475569;
  --color-text-muted: #64748b;
  --color-text-subtle: #94a3b8;

  /* Accent: indigo */
  --color-accent: #4f46e5;
  --color-accent-hover: #4338ca;
  --color-accent-soft: #eef2ff;
  --color-accent-text: #3730a3;
  --color-on-accent: #ffffff;
  --focus-ring: 0 0 0 3px color-mix(in srgb, var(--color-accent) 35%, transparent);

  /* Status colors (kept from the original palette; not the accent) */
  --color-success: #059669;
  --color-success-soft: #d1fae5;
  --color-success-text: #065f46;
  --color-warning: #ea580c;
  --color-warning-soft: #fed7aa;
  --color-warning-text: #92400e;
  --color-danger: #dc2626;
  --color-danger-hover: #b91c1c;
  --color-danger-soft: #fecaca;
  --color-danger-text: #991b1b;
  --color-danger-bg: #fef2f2;
  --color-info: #2563eb;
  --color-info-soft: #dbeafe;
  --color-info-text: #1e40af;

  /* Sidebar: DARK slate */
  --sidebar-bg: #0f172a;
  --sidebar-border: rgb(255 255 255 / 0.08);
  --sidebar-text: #f8fafc;
  --sidebar-text-muted: #94a3b8;
  --sidebar-hover-bg: rgb(255 255 255 / 0.06);
  --sidebar-active-bg: rgb(255 255 255 / 0.10);
  --sidebar-active-text: #ffffff;
  --sidebar-accent: #818cf8; /* lighter indigo: the accent itself is too dark on slate */

  /* Density: COMFORTABLE */
  --card-padding: var(--space-6);
  --page-padding: var(--space-8);
  --grid-gap: var(--space-6);

  /* Type */
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  --text-xs: 12px;
  --text-sm: 13px;
  --text-base: 14px;
  --text-md: 15px;
  --text-lg: 16px;
  --text-xl: 20px;
  --text-2xl: 24px;
  --text-3xl: 28px;
  --text-4xl: 32px;
  --text-5xl: 36px;

  /* Shell layout */
  --sidebar-width: 240px;
  --sidebar-width-collapsed: 64px;
  --topbar-height: 56px;
  --content-max-width: 1440px;
  --icon-size: 20px;
  --control-height: 40px;
  --transition-fast: 150ms ease;
}

@media (prefers-reduced-motion: reduce) {
  :root { --transition-fast: 0ms; }
}

/* ==========================================================================
   Base
   ========================================================================== */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: var(--font-sans);
  font-size: var(--text-base);
  background: var(--color-bg);
  color: var(--color-text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.skip-link {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  z-index: 100;
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-on-accent);
  font-weight: 600;
  text-decoration: none;
  transform: translateY(-200%);
}
.skip-link:focus { transform: none; }

/* ==========================================================================
   Shell: sidebar | (top bar, toolbar, content)
   ========================================================================== */
.app-shell {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  min-height: 100vh;
}

.app-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 30;
  height: var(--topbar-height);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.topbar__inner {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: 100%;
  max-width: var(--content-max-width);
  margin: 0 auto;
  padding: 0 var(--page-padding);
}

.topbar__actions {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-left: auto;
}

/* Menu button and brand only exist in the phone top bar */
.menu-button,
.topbar__brand { display: none; }

.menu-button {
  place-items: center;
  width: var(--control-height);
  height: var(--control-height);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-strong);
  cursor: pointer;
  flex-shrink: 0;
}
.menu-button:hover { background: var(--color-bg); }
.menu-button svg {
  width: var(--icon-size);
  height: var(--icon-size);
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.topbar__brand {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-lg);
  font-weight: 700;
  color: var(--color-heading);
}

/* Sidebar brand (slot content). Colors come from the dark sidebar tokens. */
.brand-mark {
  display: grid;
  place-items: center;
  width: var(--space-10);
  height: var(--space-10);
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-on-accent);
  flex-shrink: 0;
}
.brand-mark svg {
  width: var(--icon-size);
  height: var(--icon-size);
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.brand-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}
.brand-name {
  font-size: var(--text-md);
  font-weight: 700;
  color: var(--sidebar-text);
  letter-spacing: -0.01em;
}
.brand-subtitle {
  font-size: var(--text-xs);
  color: var(--sidebar-text-muted);
}

.main-content {
  flex: 1;
  width: 100%;
  max-width: var(--content-max-width);
  margin: 0 auto;
  padding: var(--page-padding);
  outline: none;
}

@media (max-width: 767px) {
  .app-shell { grid-template-columns: minmax(0, 1fr); }
  .menu-button { display: grid; }
  .topbar__brand { display: block; }
  .topbar__inner { padding: 0 var(--space-4); }
  .topbar__actions { gap: var(--space-2); }
  .main-content { padding: var(--space-4); }
}

/* ==========================================================================
   Shared page building blocks
   ========================================================================== */
.page-header {
  margin-bottom: var(--space-6);
}
.page-header h2 {
  font-size: var(--text-2xl);
  font-weight: 700;
  color: var(--color-heading);
  margin-bottom: var(--space-1);
  letter-spacing: -0.025em;
}
.page-header p {
  color: var(--color-text-muted);
  font-size: var(--text-base);
}

/* Card: one treatment everywhere */
.card,
.stat-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: var(--card-padding);
}
.card { margin-bottom: var(--grid-gap); }

.card-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}
.card-title {
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--color-heading);
  letter-spacing: -0.01em;
}

/* Stat cards sit in an auto-fit grid */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: var(--grid-gap);
  margin-bottom: var(--grid-gap);
}
.stat-label {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-2);
}
.stat-value {
  font-size: var(--text-4xl);
  font-weight: 700;
  color: var(--color-heading);
  letter-spacing: -0.025em;
}
.stat-card.warning .stat-value { color: var(--color-warning); }
.stat-card.success .stat-value { color: var(--color-success); }
.stat-card.danger .stat-value { color: var(--color-danger); }
.stat-card.info .stat-value { color: var(--color-info); }

/* Tables scroll inside their own wrapper, never the page */
.table-container {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
}
thead {
  background: var(--color-bg);
  border-top: 1px solid var(--color-border);
  border-bottom: 1px solid var(--color-border);
}
th {
  text-align: left;
  padding: var(--space-3) var(--space-4);
  font-weight: 600;
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  white-space: nowrap;
}
td {
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--color-bg-muted);
  color: var(--color-text-strong);
  font-size: var(--text-base);
}
tbody tr { transition: background-color var(--transition-fast); }
tbody tr:hover { background: var(--color-bg); }

.badge {
  display: inline-block;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.025em;
  white-space: nowrap;
}
.badge.success,
.badge.increasing { background: var(--color-success-soft); color: var(--color-success-text); }
.badge.warning,
.badge.medium { background: var(--color-warning-soft); color: var(--color-warning-text); }
.badge.danger,
.badge.decreasing,
.badge.high { background: var(--color-danger-soft); color: var(--color-danger-text); }
.badge.info,
.badge.low { background: var(--color-info-soft); color: var(--color-info-text); }
.badge.stable { background: var(--color-accent-soft); color: var(--color-accent-text); }

.loading {
  text-align: center;
  padding: var(--space-12);
  color: var(--color-text-muted);
  font-size: var(--text-md);
}
.error {
  background: var(--color-danger-bg);
  border: 1px solid var(--color-danger-soft);
  color: var(--color-danger-text);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  margin: var(--space-4) 0;
  font-size: var(--text-md);
}
</style>
