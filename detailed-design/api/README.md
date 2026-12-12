# APIと通信契約

[ドキュメント一覧](../../README.md#ドキュメント一覧) ｜ [基本設計の通信処理](../../basic-design/05-data-and-interfaces.md#受領処理と通信の契約)

ブラウザとLocal Runnerは、それぞれ専用のAPIでControl Planeと通信します。ブラウザはセッションCookie、Local RunnerはRunner Tokenで認証します。両者のAPIは別々にバージョンを管理します。

| 調べたいこと | 参照先 |
| --- | --- |
| ブラウザとRunnerが送受信する情報、操作IDと再送 | [内部APIの要件](../../requirements/09-interface-and-artifacts.md#151-内部api)・[再送とエラー](../../basic-design/05-data-and-interfaces.md#再送とエラー) |
| 認証と認可 | [認証と権限](../../requirements/02-project-access.md)・[Runnerの認証とメッセージの認可](../../requirements/05-local-runner.md#86-runner-credentialとmessage認可) |
| 成果物の転送と監査 | [送信フロー](../../requirements/09-interface-and-artifacts.md#artifact送信フロー)・[監査対象](../../requirements/09-interface-and-artifacts.md#164-監査対象) |
| 外部プログラムやGitHubとの連携 | [外部向けAPI](../../requirements/09-interface-and-artifacts.md#152-外部向けapi)・[GitHubとリポジトリ](../../requirements/09-interface-and-artifacts.md#153-githubとrepository) |
| 通信契約の管理元と版の選び方 | [Protocolの責務](../architecture/system-architecture.md#awop-protocol)・[ADR 0008のバージョン管理方針](../../decisions/0008-decoupled-application-and-repository-boundaries.md#protocol-version境界) |

各操作のリクエストとレスポンスの定義は、[awop-protocol](https://github.com/awop-work/awop-protocol) のうち、対象のアプリケーションが参照する版で確認してください。
