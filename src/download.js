async function downloadPdf(mode = 'standees') {
  if (exporting) return;
  const standees = mode === 'standees';
  const calibration = mode === 'calibration';
  const withKill = mode === 'reference' || mode === 'kill' || (standees && state.includeKill);
  const withTokens = mode === 'tokens' || (standees && state.includeTokens && !control('export-tokens').disabled);
  exporting = true;
  refreshExportButtons();
  const status = mode === 'reference' ? control('reference-status') : standees || calibration ? control('status') : control('token-status');
  status.textContent = 'Building PDF…';
  try {
    // Freeze geometry and artwork before asynchronous image loading begins.
    const reprinting = standees && Boolean(control('reprint').value);
    const options = workshopOptions();
    if (!standees || reprinting) Object.assign(options,{roster:false,references:false,instructions:'',privateKey:false});
    const pages = standees ? selectedSheets().map(page => ({ ...page, slots: page.slots.map(item => ({ ...item, tile: { ...item.tile } })) })) : [];
    const tokens = withTokens && !reprinting ? readTokenSettings() : undefined;
    const labelSheets = mode === 'labels' ? selectedLabelPages() : undefined;
    if (!calibration && !pages.length && !withKill && !tokens?.tiles.length && !labelSheets?.length) return;
    const generated = new Date();
    const bytes = await makeStandeePdf(pages, {
      options, calibration, includeKey: standees && !reprinting && state.includeKey, generated, tokens, labelSheets,
      killTable: withKill && !reprinting ? resources.killTable : undefined, paper: state.paper,
    });
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const link = element('a');
    link.href = url;
    const title = { calibration:'Calibration', reference: 'Kill_Table', tokens: 'Tokens', kill: 'Kill_Table', labels: 'Label_Sheets', standees: 'Standees' }[mode];
    link.download = `Firelock_${title}_${generated.toISOString().replace('T', '_').replace(/[.:]/g, '-')}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status.textContent = 'PDF ready. Print at Actual Size (100%).';
    if (reprinting) {
      control('reprint').value = '';
      updateEstimate();
    }
  } catch (error) {
    status.textContent = `PDF export failed. ${error.message}`;
  } finally {
    exporting = false;
    refreshExportButtons();
  }
}

function selectedLabelPages() {
  const sheet = resources.labelSheets[Number(control('ready-label-stock').value)];
  const page = control('ready-label-page').value;
  return page === 'all' ? sheet.pages : [sheet.pages[Number(page)]];
}

function renderReadyLabelPages() {
  const sheet = resources.labelSheets[Number(control('ready-label-stock').value)];
  const select = control('ready-label-page');
  select.replaceChildren(new Option('All pages', 'all'), ...sheet.pages.map((_, index) => new Option(`Page ${index + 1}`, String(index))));
  select.value = 'all';
}
