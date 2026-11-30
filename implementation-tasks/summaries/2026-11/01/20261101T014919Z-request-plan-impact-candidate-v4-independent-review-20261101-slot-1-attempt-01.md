# request-plan-impact-candidate-v4-independent-review-20261101 実行Summary

- Task: request-plan-impact-candidate-v4-independent-review-20261101
- Worker: slot-1
- Attempt: fd137ea7-298d-44cd-9521-71a9c1cc051e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T01:49:19.619Z

## 実行結果

候補の SHA と主要な実装経路を照合した。既存の admission 検証は残るが、生成 ID を持つ既存 Task の並べ替えでは source-evidence-only の曖昧さが解消されず、正当な replay を拒否する。また、Impact 照合が admission より先に失敗するため、エラー順序は変わり得る。前候補のソース自体は提供されておらず、直接差分は確認できなかった。

## 変更Path

- なし

## 検証

- shasum -a 256: 指定された現行 storage、候補、候補 test: 3 件とも指定 SHA-256 と一致。
- 現行 storage と候補、現行 integration test と候補 test の読み取り専用 diff: 差分を確認。テスト、DB、ネットワークへのアクセスは実行していない。

## Findings

- 報告（未検証）: 要対応: 候補 request-plan-impact-candidate.ts:973-975、986-989 は、生成 ID が既存 ID と一致すれば通常解決を優先する。そのため初回に ID 省略で保存した、Task 本体と Impact が同じで source evidence ID だけ異なる 2 Task を replay 時に逆順にすると、request-plan-control.ts:796-805 の index 由来 ID はそれぞれ逆の既存 Task に一致し、hint は呼ばれない。その後 task-plan-workflow-impact.ts:77-86 の digest 検証で拒否される。候補 test:559-578、591-593 は初回に明示的な historical ID を使うため、この経路を検出しない。通常 resolver を優先する方針と並べ替え replay の両立条件を明確にし、初回も ID 省略の production-path ケースで確認する必要がある。
- 報告（未検証）: エラー順序は不変ではない。候補:953-970 は複数候補を Impact で絞り、0 件なら候補:1001 で conflict を返す。例えば失効済み membership と変更された Impact が同時にある場合、従来の生成 ID 優先解決が成功すれば admission の membership 検証で scope failure になるが、候補はその前に conflict となり得る。認可を迂回する証拠ではないが、呼び出し側に公開されるエラーの互換性は確認が必要。
- 報告（未検証）: 観察: Task と依存行は一度インデックス化され、Impact は曖昧な候補に遭遇したとき最大 1 回まとめて取得し、Task／Impact ID と照合結果を索引化する。入力配列は最大 256 件に制限されるが、候補走査や依存比較は定数時間ではなく、256 Task の測定報告は DB ロック時間を示さない。既存の project lock 取得後に追加 SELECT が入るため、保持時間の増加は未測定。追加 SELECT に明示的な行ロックはなく、これだけからロック順序の逆転は確認できない。
- 報告（未検証）: 観察: 明示 ID は候補:867-880 で固定され、最終の依存グラフ検証も残る。新しい hint は通常処理が一周して進捗しない場合だけ、依存解決済み候補に使われる。候補:1195-1203 の admission 呼び出しは残り、workflow-admission.ts:122-159 と workflow-impact.ts:40-86 は requester、membership、generation、最新 Map／Evidence、proof と digest を再検証する。safeSummary だけで受理される経路は確認できなかった。
- 報告（未検証）: 観察: safeSummary が欠落・不正、または複数候補で同じ sourceEvidenceId の場合、hint は一意に選べず conflict となる。既存データの生成時には workflow-impact.ts:98-103 が summary を保存するが、旧形式データの存在や移行条件は提供資料だけでは確認できず、移行不要とは断定できない。
- 報告（未検証）: テストは historical ID の Impact 順序、異なる evidence、変更された入力、古い Map および結果の副作用を扱う。一方、生成 ID が既存 ID と一致する場合、hint 適用時の認可失効・エラー順序、欠落 summary、依存を伴う曖昧な候補の組み合わせは追加確認が必要。コーディネーターの DB 実行結果は独立に検証していない。

## Follow-up

- 初回生成 ID の 2 Task について、source evidence のみ異なる逆順 replay を production-path DB test で検証し、期待する ID 優先規則を決定する。
- 旧データの safeSummary 保有条件と、エラー順序の変更が公開契約上許容されるか確認する。
- 前候補そのものとの直接比較が必要なら、該当 SHA の候補ファイルまたは完全なレビュー報告を提供する。
