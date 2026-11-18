# runner-artifact-retry-final-review-20261104 実行Summary

- Task: runner-artifact-retry-final-review-20261104
- Worker: slot-1
- Attempt: 8f0bdb76-48c8-48fa-981b-6b2f8ce533e5
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T04:23:50.859Z

## 実行結果

静的レビューで再送の安全性に関する2件を確認しました。RunnerのHEADは7ca261cbe1279c317f675046edb637a188f043cc、対象範囲の追跡済み差分SHA-256は9b8a0240ee2d469830689d60add64abb82cbcf9a7367c05bcdc457071c864654です。Control PlaneのHEADは033f0e0089d495ad2168a0c0b6e4bc529a412bf8で、受信実装にも未コミット差分があります。対象差分と先行指摘の全体照合は完了していないため、最終受入判断は保留です。

## 変更Path

- なし

## 検証

- 指定された要件、Ticket、関連Summary、実装、対象Unit Testの静的確認: 一部実施。テスト、ネットワーク、実ソケット、DB、ブラウザーは契約に従い未使用。実DBでの冪等性と実接続での復旧は未検証。

## Findings

- 報告（未検証）: [P1] 配送状態のない非失効outcomeを未送信とみなして再送する — src/artifacts/artifact-secret-send-retry.ts:318。公開outcomeのdeliveryは省略可能で、{ok:false, invalidateSession:false}は配送結果を示しません。しかしこの分岐はnot-sentに変換し、同ファイル:452-455で送信を再実行します。送信後に応答を得られなかったcallbackが従来形式を返すと、信頼できる受信側の重複排除なしに二重送信できます。tests/unit/awop-09-09-secret-scanner-retry.test.ts:159-172はこの再送を期待しています。省略時はunknownとし、Previewの送信関数不在のように未送信を証明できる経路だけ明示的にnot-sentを返す必要があります。
- 報告（未検証）: [P1] HTTP adapterの生成だけで受信側の冪等性を信頼する — src/transport/task-transport-http.ts:529、:1191。通常のArtifact endpoint向けに作成した全channelを登録し、src/transport/transport-session.ts:765-800はその登録を根拠に結果不明後の再送能力を発行します。接続先が照合機能を実装したControl Planeであることや互換versionであることは確認していません。実際、確認したControl Plane受信側の照合は未コミット差分にあり、接続先に反映済みとは限りません。旧受信側や別実装へ接続して保存後の応答を失うと、安全な重複排除を確認せず再送します。信頼できる受信側の能力を明示的に結び付け、確認できない接続では不確定として停止する必要があります。
- 報告（未検証）: 確認した事実: HTTP adapterはfetch開始前の失敗をnot-sent、開始後の例外・応答失敗をunknownとして返し、Session失効判定とは別に伝えます。Previewの実Compositionでは送信関数不在だけを発行元callbackに結び付けて未送信扱いとし、送信関数の例外は不確定として保持します。対応する静的テストはtests/unit/awop-09-09-secret-scanner-composition.test.ts:299、:328にあります。
- 報告（未検証）: 確認した事実: Control Planeのsrc/control-server/runner-transport/task-transport.ts:1516-1603、:1653-1660は、operation ID、Artifact ID、本文digest、スコープ等を照合し、一致時に再保存を省略します。この観察は現在のローカル作業ツリーに限られ、稼働中の受信側や実DBの保証を示すものではありません。
- 報告（未検証）: 確認した範囲では、同一Artifactの所有権、完了キャッシュ、Candidate証明、forwarded/bound Redaction、異なるArtifactの並行性に関するテストが存在します。実行はしておらず、対象差分全体と不要コード・条件複雑性の最終判断は未完了です。

## Follow-up

- 配送状態省略時と未送信が証明されたPreviewの区別を修正し、両Scanner経路で回帰確認する。
- 受信側の冪等性を信頼する条件を実装・確認し、非対応受信側では結果不明後に再送しないことを検証する。
- 残る差分と先行指摘を照合したうえで、許可された最終検証環境で実DB、実接続、再接続後の復旧を確認する。
