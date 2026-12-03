# Protocol固定版と現在のConsumer

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 依存版の不一致を確認
- Execution Repository: protocol / control-plane / runner / web
- Updated At: 2026-11-12T03:45:20Z

## 確認結果

Control Plane、Runner、Webの依存固定はProtocolの既存commit `b552ec4bff78573ee9376e7b67ea06720378d3e0`を指す。現在のProtocol作業ツリーにはその後の未コミット変更があり、各Repositoryに既に置かれているProtocol生成物は現在の変更を含む。Remote Cancelの生成物は現行Protocolから隔離ビルドしたものと3 Consumerで一致したが、固定commitから生成したものとは異なった。

固定commitのProtocolを隔離環境でビルドし、現在の各Consumerソースと組み合わせて型検査した。Runnerは新しい検証関数2件が存在せず失敗し、Control Planeは新しいResult型と検証関数など19件の型エラーで失敗した。Webの製品型検査は成功した。Consumerソースと現在の作業ツリーは照合済みである。

現在のProtocolを参照した過去の成功結果を、固定commitをクリーン取得した環境での成功とは扱わない。外部接続、Commit、Push、Lockfile変更は行っていない。新しいProtocolを各Consumerへ正式に固定するには、参照可能なProtocol revisionが必要である。

## 制限

この確認は依存版と型検査を対象とし、Hosted CIの実測や全機能の互換性を判定するものではない。
