# AWOP-08-03-C0: Analyzer resultからChange Set Draft

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.2、13.3、13.12
- 対応AC：AC-09、AC-15
- 親チケット：AWOP-08-03
- 依存：AWOP-08-02

## 目的

Analyzer resultをBaseline Mapへ直接適用せず、Node、Edge、Evidence、未確認事項を持つMap Change Set Draftへ変換する。

## Write Scope

- `src/control-server/analysis/change-set-draft.ts`
- `tests/unit/awop-08-03-change-set-draft.test.ts`
- `implementation-tasks/summaries/AWOP-08-03-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Generic Analyzer本体、Map Schema／Migration、Baseline Mapへの適用、Server側のScope／Version検証、Artifact Secret検査、Ticket statusは変更しない。C0は既存Analyzer resultとMapの既存型を利用してDraft変換の契約だけを所有する。

## 対象

- [ ] Analyzer resultからMap Change Set Draftへ変換する
- [ ] Node、Edge、Evidence、未確認事項を構造化する
- [ ] 解析できなかった範囲を未確認事項として保持する
- [ ] Project、Repository、Analyzer Version、基準CommitをDraftへ関連付ける

## 対象外

- Baseline Mapへの適用
- ArtifactのSecret検査

## 受け入れ条件

- [ ] AnalyzerがBaseline Mapを直接更新できない
- [ ] 未解析範囲を確定済みNode／Edgeとして扱わない
- [ ] IP-07AがFile Nodeと解析範囲を同じSchemaで参照できる

## 検証

- [ ] result変換のUnit Test
- [ ] Draft Schema Test

## Coordinator開始ゲート（2026-09-02）

- AWOP-08-02は`DONE`で、Generic Analyzerのresult、解析範囲、未確認事項、基準Commit、Analyzer Versionを利用できる。
- C0の開始依存はAWOP-08-02だけである。AWOP-05-05はServer側Privacy／Version検証を行うC1の依存であり、C0のDraft変換を止めない。
- C0はBaselineを更新せず、Source本文、完全Diff、Raw Log、Local absolute PathをDraftへ持ち込まない。Validationは安全なLocal Fixtureで行い、実Runner経路接続はC1以降で扱う。
