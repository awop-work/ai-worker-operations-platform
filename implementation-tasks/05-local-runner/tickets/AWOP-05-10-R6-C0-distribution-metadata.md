# AWOP-05-10-R6-C0: Control PlaneのRunner配布情報を接続する

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-control-plane
- 依存：AWOP-05-10、AWOP-09-11-R5（DONE、既存Response契約を利用）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：develop（Control Plane／Web）、main（仕様）

## 目的

ProjectSettingsReadRepositoryがrunnerDistributionを常にunavailableにしているため、検証済み配布情報を運用設定から接続する。既存8項目のMetadataとResponseを保持し、DB／認可／Runner状態は変更しない。

## Write Scope

- `src/control-server/persistence/project-settings-read-repository.ts`
- `src/control-server/runner-distribution/`
- `src/auth/server-bootstrap.ts`
- `.env.example`
- `README.md`
- `tests/unit/`

## 契約・実装制約

任意のAWOP_RUNNER_RELEASE_METADATA_FILEで指定されたJSONを読み、既存Metadataのversion、downloadUrl、sha256、architecture、operatingSystem、runtime、signature、notarizationを厳密に検証する。Download Linkは /runner/awop-runner-<version>-darwin-arm64.zip の同一Origin相対Pathだけ。対応環境はApple Silicon／macOS 26.x、checksumは64桁hex。Versionとファイル名を一致させる。未設定・読取失敗・不正JSON・不正値は既存unavailableへ倒し、Auth起動や無関係なSettingsを失敗させない。ファイル内容・Path・Raw LogはResponseやReportへ出さない。MetadataはCoordinatorが検証済みArtifactに対応付けて準備する。依存追加や外部通信は不要。

Project全体Settingsとpersonal runnerの両経路で同じ結果を使う。汎用配布Registry、独自DB、常駐監視は不要。既存Coding Skillに従い、最小の変更と注入境界を選ぶ。

## 受け入れ条件

- [x] 設定された有効Metadataを両Settings経路で返し、未設定は従来のunavailable
- [x] 不正JSON、VersionとPath不一致、外部／Traversal URL、不正checksum・対応環境を拒否する
- [x] 認可、CSRF、Project情報の公開範囲、Runner安全状態を変更しない
- [x] 対象型検査・Lint・狭い正常／否定検証・diff check成功。未実施HTTPはCoordinatorへ引継ぎ

## Coordinator Handoff

Host標準WorktreeのGroup Branchを使う。全体Stage、Commit、Push、他Groupや通常作業ツリーの編集は禁止。現存node_modulesを利用し、新しい依存取得はしない。実装完了と局所検証をReportし、HTTP／画面検証はCoordinator担当として明示する。

## Coordinator受入

6 Pathの実差分を確認。任意FileからのMetadata読取はbootstrapで一度行い、純粋な検証結果を既存Read Repositoryへ注入する。DB・認可・CSRF・Runner状態に変更なし。Versionと相対ZIP Path一致、外部／Traversal URL、不正checksum・対応環境・未署名表示／notarization失敗を局所3件で確認。Web／Control Plane Test型検査、対象Lint、Compile、diff check成功。HTTPと画面は親のCoordinator Gateに残す。
