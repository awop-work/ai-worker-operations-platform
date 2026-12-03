# AWOP-03-19: 返信待ちの状態確認と未送信メッセージの復旧

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md 6.1、利用者追加指示
- 対応AC：該当なし
- 依存：AWOP-03-18

## 目的

取得失敗やRunner接続変更で「…」だけが消えて処理完了に見える状態をなくし、メッセージ保存後の未送信を明示して重複しない復旧を可能にする。

## 調査事実と方針

Webの読取失敗はreplyPendingをfalseにする。Serverも現在Sessionの未完了Commandだけを返信待ちと判定する。appendMessageは利用者メッセージ保存後にContext取得と送信を行い、Runnerへ送れないWAITINGでも会話POSTは通常の成功を返す。表示中のRequestには利用者メッセージだけが残りCommand・Resultがないことを読み取り確認した。過去にAI回答が生成・消失したとは扱わない。

既存の保存・重複防止・認可を優先する。確認・GETではAI処理を開始せず、取得失敗を完了として扱わない。未送信・処理中・状況不明を区別し、必要な再送は同じ保存済みメッセージに対して行う。新しい承認や分析機能、無条件な自動再実行は追加しない。

## Write Scope

- Control Plane: `src/control-server/request/request-plan-control.ts`、`request-production-composition.ts`、必要な返信状態・再送用局所Module。
- Control Plane: `src/control-server/persistence/request-conversation-operation-repository.ts`、必要なメッセージ保存Mapping／Metadataと関連Test。
- Control Plane: Request Conversation Route・Serialization・依存定義と関連API／DB Test。必要な加算Schema／Migration。
- Web: `src/app/request-contract-approval.tsx`、`request-contract-approval-api.ts`、必要なLogic・CSS、Request Centerの送信API／再試行、対応Test。
- Web: 必要なBrowser API Clientのidempotency headerと関連Test。
- 要件・Ticket索引・Summary、局所検証／反映Artifact。

## 対象外

新規Task・仕様の手動生成、AI回答本文の捏造、無条件な古い操作の再実行、別Request／所有者への履歴流用、Runnerの追加機能・配布変更、Commit・Push・PR。

## 受け入れ条件

- [x] 一時的な読取失敗で、最後に確認した会話・待機状態を完了へ変更しない。処理状況を確認できない旨を表示し、復旧後にServer状態へ同期する。
- [x] 未送信・未完了・結果取得済みを区別し、RunnerのSession変更／Offlineだけで返信完了と扱わない。
- [x] メッセージ保存後に送信できなかった場合、利用者へ未送信・再試行の必要を明示する。再試行は同じメッセージと操作の識別を使い、重複保存・追加Commandを防ぐ。
- [x] 所有者・Project・最新Message／Request・Restore Generation・現在の権限を検査し、古い操作・別Sessionへの無条件な再結合をしない。GET／再取得は読取のみ。
- [x] Webの障害→復旧、送信失敗→同一再試行、Request切替、CPの実DB・認可・競合・重複を検証し、稼働Sourceへ反映する。

## 検証

- [x] 修正前に対象欠陥を検出する回帰Test。
- [x] 関連Web API／UI Tests、型検査・Lint。
- [x] CP関連Unit／API・隔離実DB Tests、型検査・Lint。
- [x] 読み取り専用Reviewと稼働反映照合。必要なMigrationは自身の加算分だけ適用する。

## 完了記録

[実行Summary](../../summaries/tickets/03-request-contract/AWOP-03-19/20261007T234105Z-coordinator.md)。18ファイルを稼働Sourceへ反映・hash照合し、対象タスクの認証済みGETでUNSENTを確認した。Schema／Runnerの変更なし。実ユーザーの再送は自動実行していない。
