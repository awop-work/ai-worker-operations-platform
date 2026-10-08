# AWOP-05-10-R77: 残した未公開修正を検証してPRへ引渡す

- 状態：DONE
- Group Branch：coordination/runner-setup-copy-20261002
- 優先度：P1
- 見積もり：1人日
- 対応要件：利用者の「ではPRを出してください」、R76で選別した未公開変更
- 依存：AWOP-05-10-R76（DONE、Source整理のみ）

## 目的と範囲

R76で残した41変更fileを新Snapshotで受入検証し、Control Plane/develop、Web/develop、Runner/main向けPRへ引渡す。仕様mainには正式Ticketとsanitized受入記録のPRを作る。Protocolは変更なし。既存Group Branchを再利用する。不要とした旧差分を戻さない。

## 子Ticketと検証所有

- [R77-C](AWOP-05-10-R77-C-control-plane-pr-validation.md)：Control Plane全体checkと修正、DB Gate準備。Coordinatorが専用DBで実行する。
- [R77-W](AWOP-05-10-R77-W-web-pr-validation.md)：Web最終check。
- [R77-R](AWOP-05-10-R77-R-runner-pr-validation.md)：Runner最終Unit/Integration/Build。

## 受け入れ条件

- [ ] 個別Source整理のEvidenceを保ち、最終Sourceの型・lint・build・全体回帰を確認。
- [ ] 2 Migration、回答済み保存/別Request拒否、notice rollback、再接続失効拒否、Heartbeat競合を新Sourceの専用DB Gateでpass/0fail/0skip確認。synthetic Runner processも今回のRunner Sourceを使用。開発DB/実AIは操作しない。
- [ ] Worker以外が失効・owner/Project/version/generation・秘密/Path・監査・明示承認をレビュー。必要な修正だけを既存Scopeへ戻す。
- [ ] 確認済みSourceのみCommit/Pushし、4RepositoryのPR URL、Head/base、差分、CI/競合状態を確認。PR本文に実機/native画面/外部AI/配布の未確認を明示。
- [ ] user-approved manual-only intake CIを維持し、その固定Runner SHAを今回受入したimmutable commitへ更新。常設DB jobを復活させない。

## 外部操作と対象外

ユーザーのPR依頼により承認済みGitHubのawop-work/{awop-control-plane,awop-web,awop-runner,ai-worker-operations-platform}に対象Source/Test/Migration/Ticket文書のCommit/Push/PR作成を行う。Credential、環境秘密、Raw log、ローカル絶対Path、ignored Artifactは送らない。Merge/Force Push、Staging/本番Deploy、アプリ署名/公証/配布/インストール、実AI診断送信は対象外。

R63/R67の未完了approved Task作成等を新機能として足さない。正式Ticket/要件とR76採用差分を根拠にする。入力は acceptance-artifacts/local-source-cleanup-r76/{control-plane,web,runner}/ と最終checksum一覧。破棄済みbranch-refresh Sourceコピーへ依存しない。

## 最新利用者指示とPR進行

追加のローカル検証を待たずにPRを作成する。PR本文は変更内容だけとする。受入済み/検証済みEvidenceは保持し、未確認ACを成功に書き換えない。Web PR #40、Runner PR #50作成済み。Control Planeと仕様PRを作成中。Runnerの署名配布/Deployを追加しない。

## PR作成記録

- Control Plane: https://github.com/awop-work/awop-control-plane/pull/134（develop）
- Web: https://github.com/awop-work/awop-web/pull/40（develop）
- Runner: https://github.com/awop-work/awop-runner/pull/50（main）
- 仕様: https://github.com/awop-work/ai-worker-operations-platform/pull/246（main）

最新利用者指示どおり追加ローカル検証を待たずPR作成を完了。受入GateのEvidenceと正式状態は別に保持し、未確認ACは未確認のまま。CI固定Runner SHAの更新は今回PR作成の前提から外し、後続確認対象として保持。

## 利用者による完了確認（2026-10-07）

利用者の「残る対象は指定9件で、その他は完了済み」という明示確認を根拠に、正式状態をDONEへ同期した。過去の実装・検証・attempt記録は当時の履歴として保持する。今回、新しい実装・テスト・受入Evidenceを作成したものではない。残作業・再Dispatch候補から除外する。
