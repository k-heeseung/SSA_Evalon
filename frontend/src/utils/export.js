import { bonusSummary } from './bonus.js';
import { calculateResult, rankResults, RESULT_METHODS } from './resultScoring.js';
import { evaluatorReview, listEvaluators } from './evaluatorResults.js';
// 평가 결과 내보내기 유틸 — ExcelJS로 .xlsx 다운로드 지원.
import ExcelJS from 'exceljs';

const RESULT_LABEL = { PASSED: '합격', FAILED: '불합격', PENDING: '미정' };

const submittedEvals = (team) =>
  team.evaluations.filter((e) => e.submission?.status === 'SUBMITTED');

// 심사위원 평균(가산점 제외). 제출된 평가가 없으면 null.
export function teamAverage(team) {
  const submitted = submittedEvals(team);
  if (submitted.length === 0) return null;
  return calculateResult({ evaluations: submitted }, 'ALL').avg;
}

// 매니저가 부여한 가산점. 없으면 0.
export function teamBonus(team) {
  if (Array.isArray(team.bonusScores)) return bonusSummary(team.bonusScores).total ?? 0;
  return team.bonusScore != null ? Number(team.bonusScore) : 0;
}

// 최종 점수 = 심사위원 평균 + 가산점. 평가·가산점이 모두 없으면 null.
export function teamFinalScore(team) {
  const base = teamAverage(team);
  if (base == null && (Array.isArray(team.bonusScores) ? bonusSummary(team.bonusScores).total == null : team.bonusScore == null)) return null;
  return Math.round(((base ?? 0) + teamBonus(team)) * 10) / 10;
}

// 최종 점수 내림차순 정렬 + base(avg)/bonus/final 부착. 값이 없는 팀은 뒤로.
export function rankedTeams(results, method = 'ALL') {
  return rankResults(results, method);
}

const sanitize = (name) => (name || 'export').replace(/[\\/:*?"<>|]/g, '_').trim();

// 숫자로 다룰 수 있으면 Number로, 아니면 빈 문자열로 (엑셀 셀이 숫자 타입이 되도록).
const numOrBlank = (v) => (v == null || v === '' ? '' : Number(v));
const roundedOrBlank = (v) => (v == null ? '' : Number(v.toFixed(1)));

// Excel 시트 이름 규칙: 31자 이하, \ / ? * [ ] : 금지, 통합 문서 안에서 대소문자 무시 중복 금지.
// used(Set)에 이미 쓴 이름(소문자)을 모아 두고, 겹치면 ' (2)', ' (3)'…을 붙인다.
export function uniqueSheetName(name, used) {
  const base = (String(name ?? '').replace(/[\\/?*[\]:]/g, '_').replace(/^'+|'+$/g, '').trim() || '시트').slice(0, 31);
  let candidate = base;
  for (let n = 2; used.has(candidate.toLowerCase()); n += 1) {
    const suffix = ` (${n})`;
    candidate = `${base.slice(0, 31 - suffix.length)}${suffix}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

// 2차원 배열(첫 행은 항목 이름 헤더) 시트들을 .xlsx 파일 하나로 다운로드한다.
// sheets: [{ name, aoa }]. 각 시트의 1행은 굵게 처리하고 스크롤 시 고정(freeze)한다.
async function downloadWorkbook(filename, sheets) {
  const wb = new ExcelJS.Workbook();
  const used = new Set();
  sheets.forEach(({ name, aoa }) => {
    const ws = wb.addWorksheet(uniqueSheetName(name, used), {
      views: [{ state: 'frozen', ySplit: 1 }], // 1행(항목 이름) 고정
    });
    ws.addRows(aoa);
    ws.eachRow((row, rowNumber) => {
      if (rowNumber > 1) row.eachCell((cell, column) => { if (column > 1 && typeof cell.value === 'number') cell.numFmt = '0.0'; });
    });
    ws.getRow(1).font = { bold: true };
    // 열 너비를 내용 길이에 맞춰 자동 조정.
    aoa[0].forEach((_, c) => {
      ws.getColumn(c + 1).width = Math.min(40, Math.max(8, ...aoa.map((r) => String(r[c] ?? '').length + 2)));
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const downloadSheet = (filename, sheetName, aoa) => downloadWorkbook(filename, [{ name: sheetName, aoa }]);

// 심사위원 한 명의 심사표 시트 내용. review는 evaluatorReview() 결과.
// 최종 제출된 심사만 점수로 쓰고, 미제출 팀은 점수 칸을 비운다.
function evaluatorSheetAoa(review, criteria) {
  const header = ['최종 순위(전체 평균)', '팀명', ...criteria.map((c) => `${c.name} (/${Number(c.maxScore)})`), '총점', '다른 심사위원 평균', '차이', '한줄 의견', '제출 상태'];
  const rows = review.rows.map((row) => [
    row.rank ?? '—',
    row.team.teamName,
    ...criteria.map((c) => (row.submitted ? numOrBlank(row.scores.get(c.id)) : '')),
    row.submitted ? numOrBlank(row.total) : '',
    roundedOrBlank(row.othersAvg),
    roundedOrBlank(row.diff),
    row.comment,
    row.submitted ? '제출 완료' : '미제출',
  ]);
  return [header, ...rows];
}

// 심사위원 표시명 — 이름이 있으면 이름, 없으면 이메일로 대체.
const evaluatorLabel = (e) => e.evaluatorName || e.evaluatorEmail;

// 전체 팀 · 심사위원별 총점 (Excel). 가산점을 사용하는 프로그램만 가산점/총합 열을 추가한다.
// 첫 시트 '전체 평가' 뒤에 심사위원마다 상세 심사표 시트를 이름순으로 붙인다.
export function exportAllTeamsExcel(programTitle, results, method = 'ALL', criteria = []) {
  // 동명이인이 있어도 열이 섞이지 않도록 evaluatorId로 열을 구분하고, 표시는 이름으로 한다.
  const evaluators = [];
  const seen = new Set();
  for (const t of results) {
    for (const e of t.evaluations) {
      if (!seen.has(e.evaluatorId)) {
        seen.add(e.evaluatorId);
        evaluators.push({ id: e.evaluatorId, label: evaluatorLabel(e) });
      }
    }
  }
  const bonusItems = results.find((t) => t.bonusScores?.length)?.bonusScores ?? [];
  const hasBonus = bonusItems.length > 0 || results.some((t) => t.bonusScore != null);
  const header = ['순위', '팀명', ...evaluators.map((e) => e.label), '평균', ...bonusItems.map((item) => `가산점: ${item.name}`), ...(hasBonus ? ['가산점 합계', '총합'] : []), '판정', '산출 방식', '산출 불가 사유', '평균 반영 심사위원'];
  const rows = rankedTeams(results, method).map((t) => {
    const scoreById = Object.fromEntries(
      submittedEvals(t).map((e) => [e.evaluatorId, e.submission.totalScore]),
    );
    return [
      t.rank ?? '—',
      t.teamName,
      ...evaluators.map((e) => numOrBlank(scoreById[e.id])),
      roundedOrBlank(t.avg),
      ...bonusItems.map((item) => numOrBlank(t.bonusScores?.find((v) => v.itemId === item.itemId)?.score)),
      ...(hasBonus ? [
        numOrBlank(t.bonus),
        roundedOrBlank(t.final),
      ] : []),
      RESULT_LABEL[t.teamStatus] ?? '',
      RESULT_METHODS[method], t.unavailableReason ?? '',
      t.evaluations.filter((_, index) => t.final != null && !t.excludedIndices.includes(index)).map(evaluatorLabel).join(', '),
    ];
  });
  const evaluatorSheets = listEvaluators(results).map((evaluator) => ({
    name: evaluator.name,
    aoa: evaluatorSheetAoa(evaluatorReview(results, evaluator.evaluatorId), criteria),
  }));
  return downloadWorkbook(`${sanitize(programTitle)}_${RESULT_METHODS[method]}_전체평가.xlsx`, [
    { name: '전체 평가', aoa: [header, ...rows] },
    ...evaluatorSheets,
  ]);
}

// 최종 결과 · 합격자만 (Excel)
export function exportFinalExcel(programTitle, results, method = 'ALL') {
  const bonusItems = results.find((t) => t.bonusScores?.length)?.bonusScores ?? [];
  const hasBonus = bonusItems.length > 0 || results.some((t) => t.bonusScore != null);
  const ranked = rankedTeams(results, method).filter((t) => t.teamStatus === 'PASSED');
  const header = ['순위', '팀명', ...(hasBonus ? ['심사위원 평균', ...bonusItems.map((item) => `가산점: ${item.name}`), '가산점 합계'] : []), '최종 점수', '판정', '산출 방식', '산출 불가 사유'];
  const rows = ranked.map((t) => [
    t.rank ?? '—',
    t.teamName,
    ...(hasBonus ? [
      roundedOrBlank(t.avg),
      ...bonusItems.map((item) => numOrBlank(t.bonusScores?.find((v) => v.itemId === item.itemId)?.score)),
      numOrBlank(t.bonus),
    ] : []),
    roundedOrBlank(t.final),
    '합격', RESULT_METHODS[method], t.unavailableReason ?? '',
  ]);
  return downloadSheet(`${sanitize(programTitle)}_${RESULT_METHODS[method]}_최종합격.xlsx`, '최종 합격', [header, ...rows]);
}

// 심사위원 한 명의 심사표 (Excel). review는 utils/evaluatorResults.js의 evaluatorReview() 결과.
// 최종 제출된 심사만 점수로 쓰고, 미제출 팀은 점수 칸을 비운다.
export function exportEvaluatorExcel(programTitle, evaluatorName, review, criteria) {
  return downloadSheet(`${sanitize(programTitle)}_${sanitize(evaluatorName)}_심사표.xlsx`, '심사표', evaluatorSheetAoa(review, criteria));
}
