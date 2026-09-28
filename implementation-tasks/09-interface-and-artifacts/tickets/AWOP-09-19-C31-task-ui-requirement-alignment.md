# AWOP-09-19-C31: Task表示と手動検証からPRまでの要件整合

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.1、7.6〜7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19
- 依存：AWOP-09-19-C3、AWOP-09-19-C11-D3、AWOP-09-19-C21
- 所有Repository：`spec`

## 目的

利用者が求めるTask表示と手動操作を、内部WorkflowとFinalizerの安全条件を保った実装可能な要件へ揃える。

## Write Scope

- `requirements/04-workflow.md`
- `requirements/09-interface-and-artifacts.md`

## 対象

- [x] 利用者向けTask状態と内部工程を区別し、内部工程名を通常画面へ表示する旧規定を改める
- [x] Task詳細はQueueの数字での順番ではなく着手可能性と必要な解除条件を示す。Task一覧の内部ID・冗長な次操作と、関連Task・PR・承認への導線を整理する
- [x] Task Assigneeが未Commit変更の検証からCommit、Push、Draft PR作成までを一つの明示操作として開始できる要件を定める。既存Verifier／Finalizerの順序、認可、検証成功、内容照合、Audit、安全停止を維持する
- [x] Projectの自動Commit／Push／Draft PR設定と、担当者の明示した手動操作の関係を明確にする
- [x] 実装前の不明なContractや変更が必要なAPIを、後続Runtime Ticketの判断事項として記録する

## 対象外

- Runtimeの実装、DB／API／Protocol Schemaの変更
- Human Gateの競合判定・判断選択肢の変更（AWOP-09-21）
- 根拠のない進捗率やWorkflow工程の生成

## 受け入れ条件

- [x] 要件04と09で、画面に表示するTask状態と内部工程の扱いが矛盾しない
- [x] 手動の検証開始からDraft PRまでの権限、順序、失敗時の停止・再開が既存安全条件と整合する
- [x] Queue順位を画面から外しても、実行可否・依存・競合を利用者が判断できる情報が定義される
- [x] 後続のWeb／Control Plane／Runner実装のScopeと未決定事項を誤って受入済みと扱わない

## 検証

- [x] 要件04／09の用語、参照、状態、権限、Finalizer順序の整合
- [x] `git diff --check`

## 実装メモ

現行04の「現在の内部工程はTask Detailへ表示」と09の内部工程・Queue順序表示は、利用者の新しい指示と食い違う。仕様の修正だけを先行し、必要なRuntime変更は正式な別Ticketへ分ける。AWOP-09-21のHuman Gate・Role更新は推測で取り込まない。

## 受入記録

要件04／09の2ファイルのみをcommit `19e155f`で変更。内部工程の非表示、Taskの着手可能性、手動Finalizerの検証→Commit→Push→Draft PRと失敗時の停止・再開を照合した。Runtime契約の未決定事項は要件09 15.1に明記し、実装済みとは扱わない。`git diff --check 19e155f^ 19e155f`成功。
