export default function ThirdPartyLicenses() {
  const source = `${import.meta.env.BASE_URL}notation-source/`;
  const repository = 'https://github.com/robchendev/GuitarDB';
  const revision = import.meta.env.VITE_SOURCE_COMMIT;
  return (
    <>
      <h1>Licenses</h1>
      <h2>GuitarDB</h2>
      <ul>
        <li>
          <a href={`${repository}/tree/${revision}`}>Source code</a>
        </li>
        <li>
          <a href={`${repository}/blob/${revision}/LICENSE`}>License</a>
        </li>
      </ul>
      <h2>alphaTab 1.9.0</h2>
      <ul>
        <li>
          <a href={`${source}alphaTab-NOTICE.txt`}>alphaTab 1.9.0 notices</a>
        </li>
        <li>
          <a href={`${source}MPL-2.0.txt`}>MPL-2.0</a>
        </li>
        <li>
          <a href={`${source}alphaTab-1.9.0-source.tgz`} download>
            Corresponding source
          </a>
        </li>
      </ul>
      <h2>Bravura</h2>
      <a href={`${source}Bravura-OFL.txt`}>SIL Open Font License 1.1</a>
      <h2>Sonivox</h2>
      <ul>
        <li>
          <a href={`${source}Sonivox-NOTICE.txt`}>Sonivox notice</a>
        </li>
        <li>
          <a href={`${source}Apache-2.0.txt`}>Apache-2.0</a>
        </li>
      </ul>
    </>
  );
}
