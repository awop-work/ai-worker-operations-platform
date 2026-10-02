# AWOP-05-10-R6-C11: Runnerの背景項目をApp名へ関連付ける

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-runner
- 依存：AWOP-05-10-R6-C10（DONE）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：main（Runner）

## 目的・根拠

利用者が表示名の実修正を依頼。AssociatedBundleIdentifiersと署名Team一致、LaunchServices登録だけでは、ProgramArgumentsがcurrent/bin/awop-runner（App外のsymlink）の場合にmacOS BTMのParent Identifierが署名者名のまま。Coordinatorが同じ署名済み実行ファイルをcurrent/AWOP Runner.app/Contents/MacOS/awop-runnerで登録する可逆試験を実施し、BTMのNameがAWOP Runner、Parent Identifierが2.app.awop.runnerになったことを確認した。前回のキャッシュ原因という仮説は確定原因ではなかった。

## Write Scope

- `src/installation/installation-lifecycle.ts`
- `src/installation/launch-agent.ts`
- `tests/unit/awop-05-08-runner-installation-lifecycle.test.ts`
- `tests/unit/awop-05-04-launchagent.test.ts`
- `package.json`
- `package-lock.json`
- `node_modules/.cache/awop-05-10-r6-c11/`

## 範囲

install/updateが作るLaunchAgentの実行パスをcurrent内のApp実行ファイルへ変更する。既存bin/awop-runner CLIは保持。旧plistをupdate/unregisterで安全に扱う。installRoot/current、署名、ユーザー境界、実行引数・状態を保持する。旧経路を必要な解除時だけ扱い、不要な汎用互換を追加しない。最小限の既存テスト調整とBuild・配布検証を行う。Version 0.1.5。C3〜C10差分を保持。名前変更以外の動作や他App、SMAppService移行、BTM全体reset、Commit、Apple送信、HOMEへの実更新はWorkerが行わない。

## 受け入れ条件

- [x] install/updateのProgramArgumentsがcurrentのApp内署名実行ファイルを指す
- [x] 旧bin経路のplistからのupdate/unregisterが安全境界を保持する
- [x] 変更に近い既存テスト・型検査・Build・unsigned配布検証に成功する
- [x] 0.1.5のArtifactとchecksumを引き渡す

## Handoff

成功済みの署名や全体テストは反復しない。前回と同じNode Runtimeを使用。Artifactはnode_modules/.cache/awop-05-10-r6-c11へ作成し、Coordinatorがlocal-artifacts/AWOP-05-10-R6-C11/unsignedへ永続保存する。Coordinatorが署名・公証・Mac更新後にBTMの実表示を受入確認する。

## Coordinator受入

Report回収、C10との差分を確認。App内のcurrent実行パスと旧bin経路の限定受入、引数・Label・所有境界の検証を確認。対象19件、型検査、Build、配布検証成功。永続Artifactをlocal-artifacts/AWOP-05-10-R6-C11/unsignedへ保存しSHA-256 b5b6920b9212597d204e2977807dde72e92df796f1f97edb3fee20f32c0cb370を確認。実署名・公証・更新は継続する。
