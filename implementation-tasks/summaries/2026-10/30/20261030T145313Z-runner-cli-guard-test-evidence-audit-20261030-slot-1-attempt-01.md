# runner-cli-guard-test-evidence-audit-20261030 実行Summary

- Task: runner-cli-guard-test-evidence-audit-20261030
- Worker: slot-1
- Attempt: 1336911c-9b00-4700-9da1-52409f25cb72
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-10-30T14:53:13.024Z

## 実行結果

指定された CLI 基準版の判定条件と既存テストを読み取り専用で照合した。Task claim/read の結果 identity は各項目の不一致が個別に検証されている一方、登録結果と install 結果には複数条件を同時に不正にしたテストしか確認できず、個々の条件が欠落した場合の回帰を検出できない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/runtime/cli.ts: bf27ba69e7ef4fb5b6c66fb601eac14bf970fdcb00ea0c56b848dd32216a827e。指定基準と一致。
- 対象ソース・テストの静的確認: テストは実行していない。以下はテストコードの存在とアサーションに基づく評価であり、実行成功の証拠ではない。

## Findings

- 報告（未検証）: 観察：登録・再認証の引数 guard は src/runtime/cli.ts:737 でコマンド種別、引数数、2つの固定位置の flag を組み合わせ、その後 URL と pairing code を別途検証する。tests/unit/awop-05-02-cli.test.ts:47,65 に両コマンドの正常系、同:83,103,231 に余分な引数、不正 URL・code、欠落の拒否がある。flag の順序違い、同数の未知 flag、再認証の異常系は直接のケースを確認できなかった。
- 報告（未検証）: 観察：登録結果は src/runtime/cli.ts:317 で plain record と厳密な key 集合を確認し、同:346 で status、runner ID、owner ID、origin の存在、restore generation を混合判定し、同:356 で canonical origin を別途判定する。tests/unit/awop-05-02-cli.test.ts:129 は正常結果、同:189 は複数の key 欠落と誤 status を同時に含む異常結果を検証する。後者は key 集合で先に拒否されるため、各 field の不正、余分な key、非 canonical origin の個別拒否をこの CLI 境界で保証しない。提案：有効な結果から一項目ずつ変更する代表ケースを既存テストに加えることを検討する。
- 報告（未検証）: 観察：install 引数の src/runtime/cli.ts:720 は command、引数数、flag、directory の非空・trim・制御文字を組み合わせる。tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:38 は正常、欠落、空、前後空白、余分な引数、別 flag を検証する。制御文字入り directory の直接テストは確認できなかった。directory の各条件は一つの field に対する検証であり、独立した業務判断ではない。
- 報告（未検証）: 観察：install 結果の src/runtime/cli.ts:433 は record・厳密な key 集合と、installed status、version 形式、previousVersion が null、availability が PAUSED という別々の結果条件を検証する。tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:55 は正常結果と、status・previousVersion・availability が同時に不正な結果を検証する。最初の不正条件で拒否されるため、各条件の単独不正、version 形式、欠落・余分な key の CLI 境界の保護は確認できなかった。提案：特に安全停止を表す availability と previousVersion を有効な他項目と組み合わせて個別に拒否するケースを検討する。
- 報告（未検証）: 観察：Task claim の src/runtime/cli.ts:639 は結果 parser の成功後、action、task ID、共通 request identity を照合する。共通 identity は同:629 の operation ID、project ID、runner binding ID、client の4項目。tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:194,354 は正常・サーバー拒否結果、 malformed 結果、および6項目それぞれの単独不一致で失敗と stdout 抑止を確認する。結果 identity 条件ごとの明確な欠落は見つからなかった。
- 報告（未検証）: 観察：Task read の src/runtime/cli.ts:659 は結果 parser の成功後、同じ4項目の共通 identity を照合する。tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:201,283 は両 client の正常系、malformed 結果と4項目それぞれの単独不一致を検証する。identity 条件ごとの明確な欠落は見つからなかった。
- 報告（未検証）: 観察：共通 Task flag 処理の src/runtime/cli.ts:472 は引数の数、許可 flag、値の存在、重複、集合の完成を検証する。tests/unit/awop-05-02-cli.test.ts:250 は receive、resume、list、answer それぞれについて正常入力と重複、未知 flag、欠落、余分な引数を検証し、異常入力では操作が呼ばれないことも確認する。receive に previous execution を渡す場合と resume で欠落する場合も拒否する。flag の並べ替えを受け入れる正常ケースは確認できなかった。
- 報告（未検証）: 区別：src/runtime/cli.ts:297,309,506,514 の opaque ID、Task ID、client、choice は各 field の形式検証であり、独立した複数 field の混合 guard ではない。src/runtime/cli.ts:523,563,693 の action・list・answer・finalize 選択はコマンド dispatch と action 固有の flag 集合の選択であり、結果 identity の混合照合とは別である。既存テストは不正 ID・client・choice、および receive／resume／list の正常・不正 action を扱う。
- 報告（未検証）: 仕様との関係：requirements/05-local-runner.md:8.1,8.2,8.6 は登録 binding、安全な受領停止、古い結果の拒否を定める。ただし各 CLI guard の細かな field 組み合わせをこの文書だけから新たな仕様要件として断定していない。

## Follow-up

- なし
