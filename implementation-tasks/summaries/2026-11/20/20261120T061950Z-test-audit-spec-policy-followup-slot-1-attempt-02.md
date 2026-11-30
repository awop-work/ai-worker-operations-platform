# test-audit-spec-policy-followup 実行Summary

- Task: test-audit-spec-policy-followup
- Worker: slot-1
- Attempt: 332739ab-a3d3-44e1-ac9f-e648eca63513
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-11-20T06:19:50.004Z

## 実行結果

6登録ケースを静的に再調査した。分類は U×4、C×2。前回の全Uから、後半2件は実装文字列を固定する低い回帰検出力のテストとしてCに分類する。前半4件は実運用への接続または正規のconsumerが確認できずUを維持し、Fや削除可能とは判断しない。基準コミット一致とscripts scopeの清潔さはCoordinatorの2026-11-20確認を前提とし、独立再検証はしていない。

## 変更Path

- なし

## 検証

- 読み取り専用のファイル閲覧・リポジトリ文字列検索: 実施。テスト実行、外部接続、編集なし。実行時の到達性、CI履歴、baselineの独立照合は未検証。

## Findings

- 報告（未検証）: 登録単位: scripts/deployment/rollback-recovery-policy.test.ts:36,47,58,74,95,107 の6件。:77-92の12負例、:128-143の設定値・旧名の反復はそれぞれ一つの登録内の複数入力・assertionである。
- 報告（未検証）: 1. scripts/deployment/rollback-recovery-policy.test.ts:36 — U。既知・互換の基本入力からmigrationStateまたはpriorReleaseCompatibilityをunknownにし、それぞれcontinue-stoppedと異なるreasonを検査する。scripts/deployment/rollback-recovery-policy.ts:16-23、requirements/10-deployment-and-quality.md:140。実動作に近いscripts/deployment/clean-deploy.test.ts:1364-1399と:1522以降はサービス停止や記録を観測するが、同じ入力、関数戻り値、故障箇所ではない。関数の正規利用が未確認のためAともFとも判定できず、同一境界の代替も確認できない。
- 報告（未検証）: 2. scripts/deployment/rollback-recovery-policy.test.ts:47 — U。compatibleかつapplicationOnlyFailureがtrueならapplication-rollback、falseならcontinue-stoppedと理由を検査する。実装はscripts/deployment/rollback-recovery-policy.ts:25-29、運用判断はdocs/dev/rollback-recovery-decision.md:37-50。scripts/deployment/clean-deploy.test.ts:1348-1361はHealth失敗後の旧Releaseへの切替、schema・health・記録を検証するが、boolean入力とpolicy戻り値の故障境界は別。正規consumer不明につきU。
- 報告（未検証）: 3. scripts/deployment/rollback-recovery-policy.test.ts:58 — U。incompatible時、forward可能ならforward-fix、forward不可・restore必須かつ検証済みならbackup-restore、未検証ならcontinue-stoppedを検査する。scripts/deployment/rollback-recovery-policy.ts:31-39、docs/dev/rollback-recovery-decision.md:52-70。同一関数・入出力の代替は確認できない。forward可能とrestore可能が同時に真の入力はなく、テスト名にある競合時の優先順位は直接検証しない。正規consumer不明につきU。
- 報告（未検証）: 4. scripts/deployment/rollback-recovery-policy.test.ts:74 — U。完全なvalidBackupをtrueとし、status FAILED、必須7 booleanの個別false、synthetic true、3識別子の空白という12変形をそれぞれfalseとする。scripts/deployment/rollback-recovery-policy.ts:42-69。RUNNINGや複数項目の同時欠落は明示検査しない。docs/dev/rollback-recovery-decision.md:73-85では現行StagingはBackupの有無にかかわらず非互換Migrationを拒否し、このBackup条件は将来の許可経路に必要とされる。この純粋関数は実Backupの整合性や適用前Gateへの接続を証明せず、同一入力・boolean結果・故障点の代替も未確認。
- 報告（未検証）: 5. scripts/deployment/rollback-recovery-policy.test.ts:95 — C。3ファイルに特定の否定比較文字列が存在するかだけを固定し、条件式の実行、拒否、Migrationや切替前の停止を観測しない。実装自体の条件・拒否はdeployment/staging/preflight.sh:53-56、deployment/staging/remote-deploy.sh:77-82、deployment/staging/validate-release.sh:40-42にあるが、コメントや到達不能コードに文字列を残したまま動作を壊せ、等価な書き換えにも失敗し得る。Cは重要な安全要件が不要という意味ではない。package.json:16のvalidatorは現行releaseの実検査であり、非互換入力の拒否を同じ境界で検査する代替ではない。deployment/staging/remote-preflight.sh:65-68の別Gateもこの文字列テストの対象外。完全同等の負例は確認できない。
- 報告（未検証）: 6. scripts/deployment/rollback-recovery-policy.test.ts:107 — C。7設定値、grep断片、診断文がソースに存在し旧3名が存在しないことを検査するが、実行時の受理・拒否は観測せず、旧名不在は旧環境変数の拒否を意味しない。実制御はdeployment/staging/remote-preflight.sh:331-344、要求値はrequirements/10-deployment-and-quality.md:163-165。scripts/deployment/clean-deploy.test.ts:1244-1259はAWOP_CANCEL_BATCH_SIZE=10欠落時に実preflight fixtureの非zero、診断、失敗記録を観測するが、他6値や旧名の入力・観測・故障境界を代替せず、この文字列検査とも同一ではない。文字列が残ったままループを無効化できるため挙動保証ではなくC。
- 報告（未検証）: Consumer追跡: リポジトリ内の関数名・モジュール名の文字列検索では定義scripts/deployment/rollback-recovery-policy.ts:16,57以外の実コード一致は対象テストのみ。package.json:17、tsconfig.deployment-tests.json:3-8ではpolicyをテスト用にcompileする。Stagingの実フローは.github/workflows/deploy-staging.yml:324,498 → deployment/staging/preflight.sh:204-206、deployment/staging/deploy.sh:119-124 → remote shellで、Nodeのinline moduleとシェルが個別に検証する。deployment/staging/remote-deploy.sh:380-442はmigration状態・prior release provenanceを独自に確認し、同:853,862,909でapplication failureに呼び出される。Productionも.github/workflows/deploy-production.yml:334,508から別shellを起動し、deployment/production/remote-deploy.sh:380-442に類似の独立判定がある。shell内のnode、動的import/require、source、eval、bash呼出しの検索でも対象関数への接続は確認できなかったが、文字列検索で構築された名前、未追跡・生成物、外部consumerを排除できず到達不能の証明ではない。運用Runbookと自動Gateも別物。
- 報告（未検証）: CI選択は価値と別軸: tsconfig.deployment-tests.json:3-8とpackage.json:17のcompile後*.test.js globが6件を選択する設計。.github/workflows/deploy-staging.yml:3-13,31-50と.github/workflows/deploy-production.yml:3-13,31-50は該当pathのPRと手動dispatchでvalidationを指定しplanがvalidateに依存する。先行step成功、runner、compileが前提で、実行履歴・成功・branch protectionの必須設定は未確認。未選択を根拠とするDにはしない。

## Follow-up

- 前半4件のA/F確定には、対象関数の正規consumer、生成・動的ロード、互換性・将来のmigration利用の根拠を確認する。見つからないことだけで廃止しない。
- Cの2件を整理する前に、非互換宣言や各Safety Worker設定の実入力について、対象Gateで拒否と副作用前停止を観測できる既存ケースを確認し、必要な実境界保証を維持する。
