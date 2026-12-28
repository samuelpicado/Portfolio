const NEEDS = /<link rel="(?:modulepreload|stylesheet)" href="([^"]+)"/g;

const bring = (address) => fetch(address, { priority: 'low' }).then((response) => response.text());

async function fetchAhead(address) {
  const page = await bring(address);
  await Promise.all([...page.matchAll(NEEDS)].map(([, name]) => bring(new URL(name, address))));
}

self.onmessage = ({ data }) => fetchAhead(data).catch(() => {}).then(() => self.close());
