# control-approved-projection-review-v2-20261104 実行Summary

- Task: control-approved-projection-review-v2-20261104
- Worker: slot-2
- Attempt: 9b52ed70-47ee-4e3e-8100-c9445444d082
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T11:48:32.181Z

## 実行結果

一覧・詳細経路の結果変換とProject境界を読み取りで確認した。注入ポートの結果を信頼済みとして扱う問題が残る。実DBと型検査は未実行で、指定範囲外のコンパイル利用箇所は確認できていない。

## 変更Path

- なし

## 検証

- 読み取り専用のgit diff・ソース検索: 指定範囲の現行ソースとHEAD、および指定された要件・Summaryを確認した。テスト、DB、ネットワークは使用していない。

## Findings

- 報告（未検証）: [問題] src/control-server/request/request-api.ts:591-599,683-686 は注入されたprojectionの結果オブジェクトをそのまま信頼する。ポートは任意の {outcome: 'INPUT_INVALID'} で、発行済みProjectContextを受け取った場合でも信頼済みの入力エラーを生成できる。また {outcome: 'OK', records: ...} で成功値を供給できる。詳細経路はRequest・Version・Requesterの一部を照合するが、ApprovalのprojectIdなどを検証せず、一覧経路は配列をそのまま返す。HTTP一覧のserializerは構造とProject等を検査するが、承認の実在は証明しない。これは注入ポートを信頼境界に含める設計上の前提であり、結果への変更だけで注入値の真正性は保証されない。失敗分類と成功値の真正性が必要なら、生成元を限定し、境界で検証する必要がある。
- 報告（未検証）: [観測] 同ファイル:425-432,600,687-688 では外部から投げられた未認識エラーは再送出される。tests/unit/awop-03-07-approved-public-projection.test.ts:285-292 は偽装した旧projection error codeが内部エラーに変換されないことを確認するが、偽装された結果オブジェクトや詳細経路は検証していない。
- 報告（未検証）: [観測] persistence/project-context.ts:100-131 は発行済みオブジェクトの識別を検証するが、発行自体は認可ではない。authorization/project-authorization.ts:481 とproject-scope-runner.ts:354に発行箇所があり、projectionはapproved-public-projection.ts:161-194,345-346で発行済みContextを要求する。HTTP一覧はroute-implementation.ts:621-630で認証とProject閲覧認可を行う。
- 報告（未検証）: [観測] approved-public-projection.ts:399-443 はAPPROVEDのRequest、Project、Request、Requester、Version、Approvalを照合し、承認レコードなしは一覧から除外する。:254-284,449-499 はCONFIRMED Evidenceと公開可能Artifact等を絞る。Task IDは形式検査されるが、ここではTask自体との結合を照合しない。これらの振る舞いはHEADにも存在し、本変更による新規回帰とは判定していない。
- 報告（未検証）: [観測] 一覧・詳細ともINPUT_INVALIDはRequest API入力エラー、STORE_UNAVAILABLEとINVARIANT_VIOLATIONは不変条件エラーになる。空の承認一覧は一覧で成功し、所有済みAPPROVED Requestの詳細で対象が見つからなければ不変条件エラーとなる。HEADとの対応を確認した。
- 報告（未検証）: [観測] tests/unit/cli-chat-intake.test.ts:351-363 とtests/integration/awop-03-08-reapproval.test.ts:72,274-277 の注入fixtureは新しい結果形式に更新済み。指定された読み取り範囲では削除された旧projection・RequestApiコンストラクターの残存呼び出しは見つからなかった。
- 報告（未検証）: [観測] projection固有のError factoryとthrow-only helperは削除されている。一方、request-api.ts:115-134,281-284にはRequest API用のError familyとthrow-only helperが残る。Request API全体に使われており、このレビュー範囲の証拠だけでは削除が安全とは判断できない。指定ファイルには本件以外の既存差分も混在しており、各差分の所有者や本タスクによる導入は特定できない。

## Follow-up

- 注入projectionの結果を信頼済みとする契約を明示するか、入力エラー・成功値を偽装できない境界に変更し、一覧と詳細の両方に回帰検証を追加する。
- 許可された範囲で全コンパイル利用箇所の型検査と、専用テストDBによる必須integration gateを実行する。提供された前回Summaryでは型検査は中断され、実DBも未実行と報告されている。
