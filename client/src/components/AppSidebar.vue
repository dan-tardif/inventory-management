<!--
  Left navigation. State comes from composables/useSidebar.js via App.vue.
  Brand content goes in the #brand slot; anything with class "brand-text" is hidden in icons-only mode.
-->
<template>
  <aside
    id="app-sidebar"
    ref="root"
    class="sidebar"
    :class="{ 'is-collapsed': collapsed, 'is-open': mobileOpen }"
    @keydown.esc="$emit('close')"
    @keydown.tab="trapFocus"
  >
    <div class="sidebar__brand">
      <slot name="brand" />
    </div>

    <nav class="sidebar__nav" :aria-label="ariaLabel">
      <!-- vue-router 4 has no `exact` prop; the active-class CSS below handles "/" -->
      <router-link
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="sidebar__link"
        :title="collapsed ? item.label : undefined"
        :aria-label="collapsed ? item.label : undefined"
        @click="$emit('close')"
      >
        <svg class="sidebar__icon" viewBox="0 0 24 24" aria-hidden="true">
          <path :d="item.icon" />
        </svg>
        <span class="sidebar__label">{{ item.label }}</span>
      </router-link>
    </nav>

    <button
      type="button"
      class="sidebar__collapse"
      :aria-expanded="!collapsed"
      aria-controls="app-sidebar"
      :aria-label="collapsed ? expandLabel : collapseLabel"
      @click="$emit('toggle-collapse')"
    >
      <svg class="sidebar__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path :d="collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'" />
      </svg>
    </button>
  </aside>
  <div v-if="mobileOpen" class="sidebar-backdrop" @click="$emit('close')" />
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({
  navItems: { type: Array, required: true },
  collapsed: Boolean,
  mobileOpen: Boolean,
  ariaLabel: { type: String, default: 'Main navigation' },
  collapseLabel: { type: String, default: 'Collapse sidebar' },
  expandLabel: { type: String, default: 'Expand sidebar' }
})
defineEmits(['close', 'toggle-collapse'])

const root = ref(null)

// Only elements that are actually rendered can take focus; the collapse button
// is display:none inside the mobile drawer, so it must be filtered out.
const focusables = () =>
  [...root.value.querySelectorAll('a[href], button')].filter((el) => el.offsetParent !== null)

// Move focus into the drawer when it opens. This works only because .is-open
// switches visibility instantly (see CSS); a transitioned visibility would
// still be hidden here and focus() would silently fail.
watch(() => props.mobileOpen, async (open) => {
  if (open) {
    await nextTick()
    focusables()[0]?.focus()
  }
})

function trapFocus(e) {
  if (!props.mobileOpen) return
  const els = focusables()
  const first = els[0]
  const last = els[els.length - 1]
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
}
</script>

<style scoped>
.sidebar {
  position: sticky;
  top: 0;
  align-self: start;
  height: 100vh;
  width: var(--sidebar-width);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-3);
  background: var(--sidebar-bg);
  color: var(--sidebar-text);
  border-right: 1px solid var(--sidebar-border);
  transition: width var(--transition-fast);
  overflow-x: hidden;
  overflow-y: auto;
}
.sidebar__brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--topbar-height);
  padding: 0 var(--space-1);
  border-bottom: 1px solid var(--sidebar-border);
  margin-bottom: var(--space-3);
  padding-bottom: var(--space-3);
}

/* Icons-only mode: labels and brand text hidden, icons centered */
.sidebar.is-collapsed { width: var(--sidebar-width-collapsed); }
.sidebar.is-collapsed .sidebar__label,
.sidebar.is-collapsed :deep(.brand-text) { display: none; }
.sidebar.is-collapsed .sidebar__link { justify-content: center; padding-inline: 0; }
.sidebar.is-collapsed .sidebar__brand { justify-content: center; padding-inline: 0; }

.sidebar__nav { display: flex; flex-direction: column; gap: var(--space-1); flex: 1; }
.sidebar__link {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
  border-radius: var(--radius-md);
  color: var(--sidebar-text-muted);
  font-size: var(--text-base);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: background var(--transition-fast), color var(--transition-fast);
}
.sidebar__link:hover { background: var(--sidebar-hover-bg); color: var(--sidebar-text); }
/* vue-router sets these classes, plus aria-current="page" on the exact match.
   "/" is a prefix of every route, so it only counts as active when exact. */
.sidebar__link.router-link-exact-active,
.sidebar__link.router-link-active:not([href="/"]) {
  background: var(--sidebar-active-bg);
  color: var(--sidebar-active-text);
}
/* Dark sidebar: accent bar on the leading edge and an accent-colored icon */
.sidebar__link.router-link-exact-active::before,
.sidebar__link.router-link-active:not([href="/"])::before {
  content: '';
  position: absolute;
  inset-block: var(--space-2);
  inset-inline-start: calc(var(--space-1) * -1);
  width: var(--space-1);
  border-radius: var(--radius-sm);
  background: var(--sidebar-accent);
}
.sidebar__link.router-link-exact-active .sidebar__icon,
.sidebar__link.router-link-active:not([href="/"]) .sidebar__icon { color: var(--sidebar-accent); }
.sidebar__link:focus-visible,
.sidebar__collapse:focus-visible { outline: none; box-shadow: var(--focus-ring); }

.sidebar__icon {
  width: var(--icon-size); height: var(--icon-size); flex-shrink: 0;
  fill: none; stroke: currentColor; stroke-width: 1.75;
  stroke-linecap: round; stroke-linejoin: round;
}
.sidebar__collapse {
  align-self: flex-end;
  display: grid;
  place-items: center;
  padding: var(--space-2);
  border: 1px solid var(--sidebar-border);
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--sidebar-text-muted);
  cursor: pointer;
  transition: background var(--transition-fast), color var(--transition-fast);
}
.sidebar__collapse:hover { background: var(--sidebar-hover-bg); color: var(--sidebar-text); }
.sidebar.is-collapsed .sidebar__collapse { align-self: center; }

/* Phones: off-canvas drawer. Always full width with labels; no collapse toggle. */
@media (max-width: 767px) {
  .sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 50;
    width: var(--sidebar-width);
    transform: translateX(-100%);
    visibility: hidden; /* closed links can't be tabbed to */
    /* visibility flips only AFTER the slide-out finishes... */
    transition: transform var(--transition-fast), visibility 0s linear var(--transition-fast);
    box-shadow: var(--shadow-lg);
  }
  .sidebar.is-open {
    transform: none;
    visibility: visible;
    /* ...but flips instantly on open, so the focus() call above succeeds */
    transition: transform var(--transition-fast), visibility 0s;
  }
  .sidebar.is-collapsed { width: var(--sidebar-width); }
  .sidebar.is-collapsed .sidebar__label,
  .sidebar.is-collapsed :deep(.brand-text) { display: revert; }
  .sidebar.is-collapsed .sidebar__link { justify-content: flex-start; padding-inline: var(--space-3); }
  .sidebar.is-collapsed .sidebar__brand { justify-content: flex-start; padding-inline: var(--space-1); }
  .sidebar__collapse { display: none; }
  .sidebar-backdrop {
    position: fixed; inset: 0; z-index: 40;
    background: var(--backdrop);
  }
}
</style>
