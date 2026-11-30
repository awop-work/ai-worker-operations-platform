# request-plan-original-workflow-candidate-review-20261101 実行Summary

- Task: request-plan-original-workflow-candidate-review-20261101
- Worker: slot-1
- Attempt: 33ede136-aaa0-4e98-ae5e-065eaf97ebf0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T01:57:17.073Z

## 実行結果

候補の本番コード差分は、workflow-source の Task ID と依存 ID の再対応付けだけを削除しています。履歴 ID 省略時の拒否を復元し、既存の完全一致チェックとローカル graph チェックを残しています。一方、変更されたテストには、依存変更と admission の副作用を十分に検出できない箇所があります。

## 変更Path

- なし

## 検証

- shasum -a 256: 現行 storage、候補 storage、候補 intake test、候補 graph test の SHA-256 は指定値と一致。比較対象の pre-dependency-change snapshot も読み取った。
- diff -u: 候補 storage と現行 source、候補 storage と指定 snapshot、および両候補テストと現行テストを静的比較した。
- tests / DB: 依頼の制約に従い実行していない。実行時の成功、失敗、rollback、CI 結果は未検証。

## Findings

- 報告（未検証）: 【要対応・テスト】候補 intake test の 570–571 行と 591–595 行では、「changed dependency」の入力も履歴 Task ID を省略している。そのため、依存関係の比較を削除しても、生成 ID と保存 ID の不一致だけで期待どおり拒否され得る。正しい保存済み Task ID を指定したまま依存だけを変更するケースを intake 経由でも確認すれば、依存チェックの回帰を検出できる。graph test の 363–367 行は正しい ID での依存変更を repository 境界で確認している。
- 報告（未検証）: 【要対応・テスト】候補 graph test の 359–362 行は拒否後に replayAdmissions.at(-1) だけを確認している。拒否前に同じ admission が再度呼ばれても末尾の値は変わらず、不要な admission 呼び出しを検出できない。拒否前後で配列全体または件数を比較するのが最小の確認となる。DB 件数の確認は残っているが、admission の呼び出し自体の検出とは別である。
- 報告（未検証）: 【観察】候補 intake test の 593–594 行は両シナリオで control conflict と repository version conflict のどちらも許容する。拒否と APPLIED receipt 不在、plan・task・group・dependency・queue の件数維持は確認するが、どちらの層で拒否されたかや error priority の回帰は識別できない。
- 報告（未検証）: 【観察】候補 storage の 1017–1077 行には保存 Task ID の完全一致、属性と scope、依存 ID の完全一致が残る。指定 snapshot と照合すると、それらの判断と既存の判定順は維持される。削除した graph 解決クエリが先に失敗する場合のエラー順は現行実装から変わるが、これは追加された remapping 経路の除去に伴うものである。
- 報告（未検証）: 【観察】request-plan-control.ts の 1932–1965 行と 1983–1997 行に、source 不在のローカル／保存済み graph 照合と競合時の再確認が残る。storage の project lock、承認済み version・scope の確認、rejectExisting、workflow admission、および transaction の呼び出し構造は候補差分で変更されていない。新しい class や relay も追加されていない。
- 報告（未検証）: 【観察】resolvePersistedTaskGraph の省略 ID 対応は、task-plan-repository.ts の matchesDependencyGraph を通じて source 不在の graph 照合に引き続き使われるため、workflow 側の呼び出しを削除しただけでは不要コードと判断できない。候補によるファイル増加はなく、分割を要する新たな責務追加もない。
- 報告（未検証）: 【未確認】指定範囲の静的比較では、変更テストが既存の認可・重複防止・rollback ケースを削除した形跡はない。ただし、それらの実 DB 実行結果や、候補を適用した最終構成での競合・権限失効・部分 commit の動的挙動は確認していない。

## Follow-up

- intake の依存変更ケースに保存済みの正しい Task ID を使い、依存差分のみで拒否されることを確認する。
- graph test で拒否前後の admission 呼び出し件数または配列全体を比較する。
- 候補適用後、担当環境で対象の実 DB 統合テスト、型検査、lint、および必要な CI gate を実行する。
