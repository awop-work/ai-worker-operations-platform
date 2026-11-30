# Conversation契約のエラー整理案

- Worker: Coordinator
- Outcome: partial（実ソース反映済み、横断検証・受入は未完了）
- Execution Repository: Protocol、Control Plane
- Updated At: 2026-11-05T17:00:00Z

## 実行結果

Protocolの独自Conversationエラーと送出だけを行う関数を組み込みのErrorに置き換え、Control Planeのテスト用Runnerが検証結果を直接分類する変更をユーザーの承認を得て反映した。公開エラーコンストラクターの互換性変更もユーザーが許可している。

## 検証

- 分離環境でProtocolのビルド、公開型の検査、unit test 262件が成功。反映後の実ソースからビルドした成果物と全テストが、検証した差分案と一致した。
- Control PlaneとRunnerは、変更案のProtocol型を使った本体・テストの型検査が成功。
- テスト用Runnerの不正入力3ケースで、変更前後の失敗段階、コード、終了状態が一致。
- Control Planeの配送routeは先行変更後にunit 4件と応答分類8ケースの比較が成功。テスト用Runnerも検証済み差分案と一致した。
- Control PlaneとRunnerのProtocolローカル依存を更新し、実ソースのビルド成果物との一致を確認した。更新前のローカル依存は保管した。
- 更新済み依存でControl PlaneとRunnerの本体・全test型検査、Control Planeの応答分類unit 4件、Runnerの会話・通信unit 30件が成功。
- 変更前後のProtocolビルドを使い、9種類の会話payloadの正常値・不正値とdeliveryを含む435ケースで、戻り値、freeze状態、失敗message・causeと、削除を許可された独自Error以外のname・codeを比較し一致した。すべての入力を網羅するものではない。
- 元のHEADと現行についても、共通の公開parser／serializerを対象に290ケースを比較し一致した。以下の不正なrequestIntakeDecisionは別途比較して差異を確認している。

## Follow-up

- 独立レビューが、不正なrequestIntakeDecisionに対する公開parserのmessage・causeが元のHEADと異なることを指摘した。HEAD、直近のError整理前、現行の3ビルドで再現し、差異は直近のError整理前から存在すると確認した。HTTP分類は変わらず、修正の要否は未確定。
- 実プロセス、DB、integration、ブラウザの検証と受入を行う。
