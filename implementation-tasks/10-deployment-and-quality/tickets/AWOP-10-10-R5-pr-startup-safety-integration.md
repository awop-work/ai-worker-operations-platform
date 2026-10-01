# AWOP-10-10-R5: まとめPRの最新Safety Worker設定との起動統合

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：1人日
- 関連親チケット：AWOP-10-10
- 依存：AWOP-10-10-R4
- Execution Repository：awop-control-plane
- Environment Profile：none
- Group Branch：delivery/awop-coordinated-fixes-20261001
- Integration target：develop

## 目的

利用者が受入済みの他対応もまとめてPR作成することを依頼。最新develop c53f52dへR4と02-10の検証済み差分を適用済み。TypecheckとTest Compile成功。対象30件中28成功、auth-server-runtime-owner.test.tsのSafety polling／local HTTP起動2件がAUTH_SERVER_RUNTIME_OWNER_CONFIGURATION_INVALIDで失敗。最新の3種Safety Worker設定と既存Fixtureを整合する最小の修正だけを行う。新機能・新Testケースは追加しない。

## Write Scope

- tests/unit/auth-server-runtime-owner.test.ts
- src/auth/server-runtime-owner.ts

## 受け入れ条件

- [ ] 最新Safety Workerの設定契約を保持し、既存失敗2ケースを修正
- [ ] HTTP loopback development起動／HTTPS維持／Safety停止順序を保持
- [ ] 対象Unit30件の成功、変更Path Lint、diff check

## 実行Context

固定Protocol361d659の生成物と最新Prisma ClientはCoordinatorが既存ローカル依存へ準備済み。新規依存／外部接続／DB操作／Commit／Push／PRは禁止。成功済みWeb Typecheckや全体Buildを反復しない。実行は既存JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test と dist/control-plane-tests/tests/unit/auth-server-runtime-owner.test.js、awop-02-01-auth-server-production-runtime.test.js、awop-09-21-c2-request-plan-control.test.js の3ファイル。既存同Branchの受入済み差分を保持する。正式Ticket／Summary／割当情報は変更しない。Coordinatorが最終受入とPRを担当。
