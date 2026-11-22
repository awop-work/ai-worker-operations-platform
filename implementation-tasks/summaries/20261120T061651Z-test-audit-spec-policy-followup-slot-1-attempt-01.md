# test-audit-spec-policy-followup 実行Summary

- Task: test-audit-spec-policy-followup
- Worker: slot-1
- Attempt: cdaa8751-efb5-4c60-ba44-aa68a5059c2a
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-11-20T06:16:51.448Z

## 実行結果

6宣言・6登録予定ケースを静的調査した。全件U（未確定）とする。指定された最適化計画のA–F定義と、作業ツリーが指定baseline 9ce6c95782272b3110f01dba66837512eb1d3738に一致する証拠を確認できず、最終分類は保留。対象2関数が実Deployから呼ばれる経路は確認できなかったが、到達不能と断定しない。テスト実行、変更、外部接続なし。

## 変更Path

- なし

## 検証

- 読み取り専用のファイル閲覧・文字列検索: 静的証拠のみ。テスト、コマンド実行によるbaseline照合、CI実行履歴の確認は行っていない。

## Findings

- 報告（未検証）: 登録単位: scripts/deployment/rollback-recovery-policy.test.ts:36,47,58,74,95,107の6つのトップレベルtest宣言。:77-92と:128-143の反復は同一テスト内の入力・assertionであり、追加登録ではない。
- 報告（未検証）: 1. scripts/deployment/rollback-recovery-policy.test.ts:36 — U。既知・互換の共通入力からmigrationStateまたはpriorReleaseCompatibilityをそれぞれunknownに変え、continue-stoppedと異なる理由を検査する。実装はscripts/deployment/rollback-recovery-policy.ts:16-23、要件はrequirements/10-deployment-and-quality.md:140。近い代替scripts/deployment/clean-deploy.test.ts:1522-1536はpost-Migration確認失敗後の停止と記録を、同:1381-1399は旧Schema検証失敗を実シェルのfixture境界で検査するが、同一入力・関数戻り値・故障点ではない。
- 報告（未検証）: 2. scripts/deployment/rollback-recovery-policy.test.ts:47 — U。互換・applicationOnlyFailure=trueでapplication-rollback、falseでcontinue-stoppedを検査する。実装はscripts/deployment/rollback-recovery-policy.ts:25-29、根拠はdocs/dev/rollback-recovery-decision.md:37-50。scripts/deployment/clean-deploy.test.ts:1348-1361はHealth失敗時の既存Releaseへの切替・記録・Schema確認を観測するが、当該boolean入力や同じ戻り値を検査しない。
- 報告（未検証）: 3. scripts/deployment/rollback-recovery-policy.test.ts:58 — U。非互換でforward可能ならforward-fix、forward不可かつrestore必須・検証済みならbackup-restore、未検証ならcontinue-stoppedを検査する。scripts/deployment/rollback-recovery-policy.ts:31-39、docs/dev/rollback-recovery-decision.md:52-70に対応。ただしforwardとrestore両条件が同時に真の入力はなく、優先順位の競合は直接検査していない。同一関数・同一入出力の代替は確認できなかった。
- 報告（未検証）: 4. scripts/deployment/rollback-recovery-policy.test.ts:74 — U。完全なvalidBackupのtrueと、status FAILED、各必須boolean欠落、synthetic、3つの空白識別子を個別に変えた12入力のfalseを検査する。scripts/deployment/rollback-recovery-policy.ts:57-69に対応。docs/dev/rollback-recovery-decision.md:73-85は将来の非互換Migration経路にBackup条件を求め、現行StagingはBackupがあっても非互換を拒否すると区別する。このテストは実Backupの整合性や実Gateへの接続を検証せず、RUNNINGや複数同時欠落も個別検査しない。同一関数・同一入出力の代替は確認できなかった。
- 報告（未検証）: 5. scripts/deployment/rollback-recovery-policy.test.ts:95 — U。Stagingの3ファイル内に非互換拒否を表す特定文字列が存在することのみ検査する。deployment/staging/preflight.sh:53-56、deployment/staging/remote-deploy.sh:77-82、deployment/staging/validate-release.sh:40-42に実際の条件と拒否があるが、正規表現の存在だけではそのコードが実行されることや副作用前に停止することを証明できず、コメント等でも満たし得る。package.json:16のcheck:deploymentは現在のrelease.jsonを実validatorに通すが、非互換入力の拒否という故障境界は同一でない。deployment/staging/remote-preflight.sh:66にも別のmanifest検査があり、対象テストはそこを直接確認しない。完全同等の負例テストは確認できなかった。
- 報告（未検証）: 6. scripts/deployment/rollback-recovery-policy.test.ts:107 — U。remote-preflight.shに7設定値、指定grep文字列、エラー文があり、3 legacy名がないことを文字列検査する。deployment/staging/remote-preflight.sh:331-344の実際の制御フローは各値の完全一致がなければexit 1、要件値はrequirements/10-deployment-and-quality.md:163-165。文字列検査は動作・到達性を保証せず、legacy名がソースにないことはlegacy環境変数の実行時拒否を意味しない。scripts/deployment/clean-deploy.test.ts:1244-1259はAWOP_CANCEL_BATCH_SIZE=10欠落を実preflight fixtureに渡し非zero・診断・失敗記録を観測するが、他の6値やlegacy名は同じ入力・観測・故障境界で網羅せず完全代替ではない。
- 報告（未検証）: Consumer追跡: scripts/deployment内で関数名とモジュール名を検索した結果、定義scripts/deployment/rollback-recovery-policy.ts:16,57以外の一致は対象testのimportと呼出しのみ。.github/workflows内の同名検索にも一致なし。Staging workflowは.github/workflows/deploy-staging.yml:324でshell preflightを起動し、deployment/staging/preflight.sh:206はremote-preflightを、deployment/staging/deploy.sh:124はremote-deployを転送する。remote-deployはshellとinline Nodeにより独自のrollback判定・provenance確認を行う（deployment/staging/remote-deploy.sh:380-442）。静的文字列検索と確認した実行経路ではpolicy関数の接続は見えないが、算出されたimport、別名、未調査の生成物や外部consumerまで不存在とは証明できない。Runbook上の運用判断と自動処理も区別する。
- 報告（未検証）: CI選択は価値と別軸: tsconfig.deployment-tests.json:3-8は対象TSをcompile対象に含み、package.json:17の生成済み*.test.js globが対象を選択する設計。.github/workflows/deploy-staging.yml:3-13,31-50と.github/workflows/deploy-production.yml:3-13,31-50は関連pathのPRおよび手動dispatchでvalidate中にtest:deploymentを指定する。先行step、runner、コンパイル成功が前提で、実行履歴・成功・必須branch protectionは未確認。

## Follow-up

- 最適化計画のA–Fの正式な定義と所在を提示し、指定baselineの対象ファイル内容を読み取り専用で照合できる手段を用意する。
- 固定baselineで他の動的ロード・生成物・正規のconsumerを必要範囲で追加追跡し、各Uの保持・改善・重複分類を確定する。
