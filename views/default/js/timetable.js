document.addEventListener('DOMContentLoaded', () => {
  const fadeStartPx = 40;
  const containers = document.querySelectorAll('.table-container');
  const singleAxis = CSS.supports(
    'named-feature(single-axis-scroll-container)',
  );
  const scrollTimeline =
    CSS.supports('view-timeline-inset: 0 100%') &&
    CSS.supports('animation-timeline: --timetable') &&
    CSS.supports('animation-range: 0% 1px');

  // Choose a layout on resize. The browser handles every frame of a swipe.
  function updateLayout(el) {
    updateScrollEnd(el);
    const table = el.querySelector('table');
    const header = table?.tHead;
    if (!header) {
      return;
    }

    const headerHeight = header.getBoundingClientRect().height;
    // Leave room for times in landscape and with large text.
    if (!headerHeight || headerHeight > window.innerHeight / 3) {
      delete el.dataset.sticky;
    } else if (el.scrollWidth <= el.clientWidth) {
      el.dataset.sticky = 'page';
    } else if (singleAxis) {
      el.dataset.sticky = 'single-axis';
    } else if (scrollTimeline) {
      el.dataset.sticky = 'timeline';
      const distance = table.getBoundingClientRect().height - headerHeight;
      header.style.setProperty('--header-travel', `${distance}px`);
    } else {
      el.dataset.sticky = 'table';
    }
  }

  function updateScrollEnd(el) {
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const distanceFromEnd = scrollWidth - clientWidth - scrollLeft;
    if (distanceFromEnd >= fadeStartPx) {
      el.style.setProperty('--scroll-fade', '1');
    } else if (distanceFromEnd <= 0) {
      el.style.setProperty('--scroll-fade', '0');
    } else {
      el.style.setProperty(
        '--scroll-fade',
        String(distanceFromEnd / fadeStartPx),
      );
    }
  }

  // Radio menus initially hide tables. Remeasure when they become visible.
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      updateLayout(target);
    }
  });
  containers.forEach((el) => {
    observer.observe(el);
    el.addEventListener('scroll', () => updateScrollEnd(el), { passive: true });
  });
  window.addEventListener('resize', () => containers.forEach(updateLayout));
});
