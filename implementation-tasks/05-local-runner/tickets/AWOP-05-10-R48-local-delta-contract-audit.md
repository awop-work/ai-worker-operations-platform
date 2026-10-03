# AWOP-05-10-R48: 全ローカル差分の照合とRepository間の契約レビュー

- 状態：DONE
- 所有Repository：ai-worker-operations-platform
- Environment Profile：none
- 優先度：P1
- 見積もり：2人日
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- 対応要件：requirements/02-project-access.md、requirements/05-local-runner.md、requirements/09-interface-and-artifacts.md、全差分をPRへ反映する利用者依頼
- 依存：R45〜R47の統合差分がWorktreeに存在。read-onlyレビューは最終受入前に先行可
- 受入Gate：R45〜R47の最終ReportとCoordinator実DB検証

## 目的

保存入力と現在の差分を照合し、各PRへの取りこぼしとRuntime間の契約不整合を確認する。製品コードを変更せず、必要な訂正はCoordinatorへ返す。

## Read Scope

仕様Repositoryの `implementation-tasks/acceptance-artifacts/pr-all-deltas-20261004/` のmanifest、base、working。固定Hostの `implementation-tasks/runtime/repositories/{runner,control-plane,web,protocol}` のSourceと差分、R45〜R47のattempt Reportを読む。通常Checkout `../awop-{runner,control-plane,web,protocol}` のstatusと保存後変更の有無も読取りで確認する。読取用の実行先指定であり、これらのPathを外部向け文書へ転載しない。

## Write Scope

- `docs/dev/pr-local-delta-audit-20261004.md`

## 受け入れ条件

- [x] manifest全184 Pathを追加／同等／安全統合／生成除外に分類し、根拠をRepository相対Pathで記録する。通常Checkoutが保存入力後に変化したPathは別途列挙し、未反映を隠さない
- [x] Repository登録URL-only／基準Branch応答・解除DELETE、TASK_READ_CONTEXT、CLI会話送信と結果取得、コメントauthorDisplayName、Runner AvailabilityをProducer／Consumer／公開Protocolと照合する
- [x] R35〜R44の認可・停止・解除・retryの保持、秘密情報／生成物／Conflict marker混入、不要コードと責務境界を読み取りでレビューし、具体的な問題を報告する
- [x] 実DB・実API・実AI・Native・CIについて局所成功と未実施を区別し、重複した全体検証や外部接続を行わない

## 検証・制約

Markdown参照と `git diff --check`。製品Code編集・Commit・Push・通常Checkout変更・DB操作・外部サービス接続は禁止。Snapshot全体はGit対象外のまま保全する。ユーザー名・絶対Path・環境値・Raw Log・署名素材を文書へ記録しない。公開契約や要件変更をレビューに紛れ込ませない。

## READY判定

R45〜R47の統合差分と初回Reportが存在し、最終Contractの読取レビューは並行可能。仕様RepositoryはCoordinatorがTicket／集計／PR引渡し文書を所有し、本Ticketは独立した監査文書のみを書くためScope非重複。Worker-3の回収後IDLEを確認。

## Coordinator受入

attempt-01〜03回収済み。184元Pathをmanifestと独立照合し、各RepoのPath数・重複・欠落がないことを確認。R49の2追加Pathとpackage更新を照合。CoordinatorがAvailability分類3PathとR50対象Pathの誤記を訂正。Producer／Consumer契約、認可・停止・解除とretry、秘密・生成物境界を確認。専用DB45件・実API/DB4件・IPC5件成功を局所Evidenceと区別。署名配布・実ユーザーApp更新・実AI・自動Pollingは未実施。
