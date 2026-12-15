// Sidebar state for a 3-tier responsive shell. Import from App.vue (the shell).
//
//   >= 1280px  full sidebar; user may collapse to icons-only (persisted)
//   768-1279px icons-only by default ("smaller screens"); toggle expands
//              temporarily and is NOT persisted, so a resize back to desktop
//              restores the user's own preference
//   < 768px    off-canvas drawer (mobileOpen); collapse state is ignored
//
// Keep the breakpoints in sync with the @media queries in AppSidebar.vue.
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const STORAGE_KEY = 'sidebar-collapsed'
const MOBILE_MQ = '(max-width: 767px)'
const TABLET_MQ = '(min-width: 768px) and (max-width: 1279px)'

export function useSidebar() {
  const userCollapsed = ref(localStorage.getItem(STORAGE_KEY) === 'true')
  const tabletExpanded = ref(false) // temporary override on tablet widths
  const isMobile = ref(false)
  const isTablet = ref(false)
  const mobileOpen = ref(false)

  // What the sidebar actually renders. Mobile always shows full labels in the drawer.
  const collapsed = computed(() => {
    if (isMobile.value) return false
    if (isTablet.value) return !tabletExpanded.value
    return userCollapsed.value
  })

  function toggleCollapse() {
    if (isTablet.value) {
      tabletExpanded.value = !tabletExpanded.value
    } else {
      userCollapsed.value = !userCollapsed.value
      localStorage.setItem(STORAGE_KEY, String(userCollapsed.value))
    }
  }

  let mqs = []
  const sync = () => {
    isMobile.value = window.matchMedia(MOBILE_MQ).matches
    isTablet.value = window.matchMedia(TABLET_MQ).matches
    if (!isMobile.value) mobileOpen.value = false
    if (!isTablet.value) tabletExpanded.value = false
  }
  onMounted(() => {
    mqs = [MOBILE_MQ, TABLET_MQ].map((q) => window.matchMedia(q))
    mqs.forEach((mq) => mq.addEventListener('change', sync))
    sync()
  })
  onBeforeUnmount(() => mqs.forEach((mq) => mq.removeEventListener('change', sync)))

  return {
    collapsed,
    isMobile,
    mobileOpen,
    toggleCollapse,
    openMobile: () => { mobileOpen.value = true },
    closeMobile: () => { mobileOpen.value = false }
  }
}
