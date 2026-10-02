# AWOP-05-10-R6-C9: Install時の配布内シンボリックリンクを保持する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-runner
- 依存：AWOP-05-10-R6-C8（DONE）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：main（Runner）

## 目的・確認済み原因

0.1.2公証と署名検証は成功。実installはRUNNER_INSTALL_LAUNCH_AGENT_FAILED、内部コードLAUNCH_AGENT_EXECUTABLE_MISSINGで復旧。stageVersionのfs.cp既定が相対launcher symlinkをSourceへの絶対linkに変更することを局所再現した。LaunchAgentのインストール先境界検証が正しく拒否している。copyでlinkをそのまま保持し、修正版0.1.3をBuildする。

## Write Scope

- `src/installation/installation-lifecycle.ts`
- `tests/unit/`
- `tests/integration/`
- `package.json`
- `package-lock.json`
- `node_modules/.cache/awop-05-10-r6-c9/`

## 制約

copyのlink保持だけ最小修正。LaunchAgentのrealpath／境界／実行可能性／署名検証を緩めない。既存状態保護・失敗復旧を維持。Test Directory Scopeはinstall copyの境界を検証する既存Testだけに限定し、1ケース程度で十分。実fs.cpの挙動を含む有効な回帰を優先。Versionは0.1.3。既存C3〜C8差分を保持。依存取得、Apple送信、実署名、Keychain、HOMEのinstall、Commitは行わない。Coordinatorが実installを検証する。

## 受け入れ条件

- [x] 配布内相対symlinkを保持し、インストール先のHostを指す
- [x] 境界・署名・復旧検査を維持し、最小対象検証が成功する
- [x] 0.1.3をNative含めBuildし、修正同梱のunsigned Artifactとchecksumを引き渡す

## Handoff

同じ既存Node Runtimeを使い、node_modules/.cache/awop-05-10-r6-c9へArtifactを作る。Coordinatorがlocal-artifacts/AWOP-05-10-R6-C9へ永続保存する。0.1.2のinstall失敗は復旧済みでcurrent・versionsは残っていない。16件の署名テスト全体の反復は不要。Buildと今回install境界の対象検証だけを行う。

## Coordinator受入・引渡し

2026-10-02：実装差分はfs.cpのverbatimSymlinks追加1行。実fsによるrelative linkとrealpathの回帰を含む対象6件・型検査・Native Build・unsigned構造検証成功。Versionは0.1.3、署名検証を保持。永続Artifactは仕様Repository隣local-artifacts/AWOP-05-10-R6-C9/unsigned。SHA-256は770c08a2868c5098a85240be52fd7ded2c3651f839bd55e2474b499d18b13b85。Coordinatorがchecksumと同梱link保持を確認した。署名・実installは親Gateに継続。Artifact出力はHandoffで指定済みでありWrite Scopeにも明記してReportを回収した。
