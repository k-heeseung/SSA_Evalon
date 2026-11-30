import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { exportAllTeamsExcel, uniqueSheetName } from '../src/utils/export.js';

const criteria = [{ id: 1, name: '기술성', maxScore: 50 }, { id: 2, name: '사업성', maxScore: 50 }];
const sub = (total, a, b, comment = '') => ({ status: 'SUBMITTED', totalScore: total, oneLineComment: comment, scores: [{ criterionId: 1, score: a }, { criterionId: 2, score: b }] });
const results = [
  { teamId: 1, teamName: 'A팀', teamStatus: 'PENDING', evaluations: [
    { evaluatorId: 1, evaluatorName: '김심사', submission: sub(80, 40, 40, '좋음') },
    { evaluatorId: 2, evaluatorName: '이:심사/위원', submission: sub(90, 45, 45) },
    { evaluatorId: 3, evaluatorName: '김심사', submission: { status: 'DRAFT', totalScore: 10, scores: [] } },
  ] },
  { teamId: 2, teamName: 'B팀', teamStatus: 'PENDING', evaluations: [
    { evaluatorId: 1, evaluatorName: '김심사', submission: sub(70, 30, 40) },
  ] },
];

test('sheet names are sanitized, truncated and deduplicated', () => {
  const used = new Set();
  assert.equal(uniqueSheetName('a/b:c', used), 'a_b_c');
  assert.equal(uniqueSheetName('A/B:C', used), 'A_B_C (2)');
  assert.equal(uniqueSheetName('가'.repeat(40), used).length, 31);
  assert.equal(uniqueSheetName('가'.repeat(40), used), `${'가'.repeat(27)} (2)`);
});

test('all-teams Excel adds one detail sheet per evaluator', async () => {
  const blobs = [];
  const prev = [globalThis.document, URL.createObjectURL, URL.revokeObjectURL];
  globalThis.document = { createElement: () => ({ click() {}, remove() {} }), body: { appendChild() {} } };
  URL.createObjectURL = (blob) => { blobs.push(blob); return 'blob:test'; };
  URL.revokeObjectURL = () => {};
  try {
    await exportAllTeamsExcel('프로그램', results, 'ALL', criteria);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await blobs[0].arrayBuffer());
    assert.deepEqual(book.worksheets.map((s) => s.name), ['전체 평가', '김심사', '김심사 (2)', '이_심사_위원']);
    const kim = book.getWorksheet('김심사');
    const header = kim.getRow(1).values;
    assert.ok(header.includes('기술성 (/50)'));
    const rows = [2, 3].map((n) => kim.getRow(n));
    const a = rows.find((r) => r.getCell(2).value === 'A팀');
    assert.equal(a.getCell(header.indexOf('기술성 (/50)')).value, 40);
    assert.equal(a.getCell(header.indexOf('총점')).value, 80);
    assert.equal(a.getCell(header.indexOf('다른 심사위원 평균')).value, 90);
    assert.equal(a.getCell(header.indexOf('한줄 의견')).value, '좋음');
    const draft = book.getWorksheet('김심사 (2)').getRow(2);
    assert.equal(draft.getCell(header.indexOf('총점')).value, '');
    assert.equal(draft.getCell(header.indexOf('제출 상태')).value, '미제출');
  } finally {
    [globalThis.document, URL.createObjectURL, URL.revokeObjectURL] = prev;
  }
});
