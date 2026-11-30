# AWOP テストケースの削除可否調査

- Worker `coordinator`
- Attempt 続きの読み取りレビューと手動調査
- Outcome `partial`
- Execution Repository `spec`
- Updated At `2026-11-18T17:32:19Z`

## 実行結果

前回582項目を独立して保存した。削除可39、移設後に削除可59、残す484。今回新たに1,882項目を判定し、削除可227、移設後に削除可145、残す1,510。累計は2,464／6,274項目。Webは731項目すべての判定を記録した。未判定はControl Plane 2,914、Runner 896の計3,810項目。

## 変更Path

- [前回判定の確定記録](../../../../docs/audits/2026-11-18/test-case-decisions-baseline.tsv)
- [現行のケース台帳](../../../../docs/audits/2026-11-18/test-case-decisions-current.tsv)
- [調査結果と判定根拠](../../../../docs/audits/2026-11-18/test-case-audit-continuation.md)

## 検証

- 台帳6,274行の識別子の重複がなく、元の582件が理由・参照先を含めて一致することを確認した。各判定に根拠があることを集計時に検査した。
- 固定ソースの隔離コピーで対象を `node --test` で実行。WebのMapは109件、3宣言を除外した106件が成功。RunnerではScannerの77件、1宣言を除外した76件が成功。Control PlaneのExplore受入・設定・通信は94件が成功した。
- 固定コミットの追跡ファイルに差分がないことと、追加した調査記録の差分形式を確認した。実DB、実Guest、実ブラウザ、実配布署名のテストは再実行していない。

## Findings

旧Command Replay、旧Web Workflow Graphには現行ルートから呼出元がなかった。受領済みResultの世代・認可・期限は現行の受領経路に引き継ぐ必要がある。代替となるDBテストが通常CIで動かない場合は、同じ検証を通常検出できる入口へ移してから削除する。製品・テスト・CIのコードには変更を加えていない。

## Follow-up

Control PlaneとRunnerの未判定宣言を、実際の処理経路と代替先を読んで判定する。Cancel Cleanupの旧永続形式には、過去に該当データを保存した経路があるか確認が残る。
