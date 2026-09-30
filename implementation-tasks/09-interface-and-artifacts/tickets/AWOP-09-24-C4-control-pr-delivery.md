# AWOP-09-24-C4: awop-control-planeの受入済み削除機能をPRへ引き渡す

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親：AWOP-09-24
- 所有Repository：awop-control-plane
- 依存：AWOP-09-24-C0、C1、C2、C3（受入済み）

## 目的

受入済み削除機能を最新developと公開Protocolで検証し、親単位PRへ引き渡す。製品要件は追加しない。

## Write Scope

- `package.json`
- `package-lock.json`
- `src/`（削除機能の接続のみ）
- `tests/`（削除機能の検証のみ）
- `prisma/`（削除機能の接続のみ）

## 受け入れ条件

- [x] 指定引渡しWorktreeだけを更新し、通常Runtimeの他者差分・09-21／22成果を保持する
- [x] 公開Protocol d3a8ddba00234ea56d867df5a727ec1e319ae71fへ依存とlockfileを固定し、clean installで再現する
- [x] 最新developを含む型検査・削除境界Test・Build・diff checkを確認し、未確認事項を明記する
- [x] 対象差分だけをCommitし、秘密値・絶対Path・Raw Log・生成物を含めない

## Coordinator Handoff

今回の引渡し先は Coordinator指定のローカル引渡し先、Branch delivery/awop-09-24-control-20261001。Coordinatorが受入済み削除差分を最新origin/developへ取込み済み、競合なし。Host標準実行先は読取だけにし、編集・Commitはこの引渡しWorktreeだけで行う。新しいWorktree作成、他Branch切替、stash、広域変更は禁止。

GitHub awop-work/awop-protocolの公開Revision取得とpackage／lockfile固定は利用者の09-24 PR依頼の承認範囲。Node24と既存npmを使用し、外部接続拒否は同範囲のescalationで処理する。WorkerはPush・PR操作をしない。最新developとの接続を検証し、削除境界で必要な修正は同attemptでまとめて終える。既存専用DB4/4＋4/4と実ChromeのEvidenceは保持し、DB認可・削除経路を変更した場合だけ該当DB Gateを再確認する。新しい機能・権限・互換処理は追加しない。

## Coordinator受入確認

最新developへの削除差分と公開Protocol固定Commit b32cdb9を確認。Host clean install 382 packages成功、WorkerのPrisma生成・schema検査・型検査・対象40件・Build・diff check成功。削除機能の追加変更なし、既存DB8件のEvidenceを保持。最終PR SnapshotのDB確認はCoordinatorが別途実行し、skipを成功と扱わない。
