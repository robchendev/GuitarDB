import { useLayoutEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';

export function DocumentTitle() {
  const { key, pathname } = useLocation();
  const [page, setPage] = useState({ key: '', name: '' });

  useLayoutEffect(() => {
    const observer = new MutationObserver(update);

    function update() {
      observer.disconnect();
      const main = document.getElementById('main-content');
      const heading = main?.querySelector('h1, h2');
      const name = (
        heading?.textContent ??
        (main?.querySelector('[role="alert"]')
          ? 'Error'
          : main?.querySelector('[role="status"]')?.textContent) ??
        (pathname === '/' ? 'The Guitar Database' : main ? '' : 'Loading...')
      )
        .replace(/\s+/g, ' ')
        .trim();

      setPage((current) =>
        current.key === key && current.name === name ? current : { key, name },
      );

      const target = heading ?? main ?? document.body;
      observer.observe(target, {
        childList: true,
        characterData: true,
        subtree: true,
      });
      // Watch heading replacement without subscribing to editor/render internals.
      for (
        let parent = target.parentElement;
        parent;
        parent = parent.parentElement
      ) {
        observer.observe(parent, { childList: true });
      }
    }

    update();
    return () => observer.disconnect();
  }, [key, pathname]);

  const name = page.key === key ? page.name : 'Loading...';
  return (
    <>
      <title>{name ? `${name} | GuitarDB` : 'GuitarDB'}</title>
      <Outlet />
    </>
  );
}
