# Stagingの稼働版と旧リリースの整理候補

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: ops
- Updated At: 2026-12-15T07:18:37Z

## 実行結果

[前回のマージ記録](./20261215T060623Z-R2-W02-merge-coordinator-attempt-01.md)の後、許可されたStaging環境だけを読み取りで確認した。サーバー13版とWeb 30版に、調査時点で使用中の参照は見つからなかった。候補は版ごとのリリース本体に限る。削除していない。

## 変更Path

なし。配布記録、検証記録、データベース、サービス設定は整理対象に含めていない。

## 検証

- SSHでStagingの環境識別を照合。systemdの稼働状態、主プロセスの作業場所、実行時の設定、現在のリンクが指す版は一致した。切り替え中の印や新規受領の保留は見つからなかった。
- 現在の配布記録から直前の版を特定し、両方のサービスで直前の成功記録と実体を確認した。現在のDBとの互換性や、実際に切り戻せることは未検証。
- バージョン名の形式が一致した89件について、実行ファイル・作業場所・開いたファイル・メモリ上のファイル、サービス定義、シンボリックリンク、版ごとの配布・試行記録を照合。候補43件への過去の参照は、稼働版より前の完了済みの記録に残っている。

## Findings

| サービス | 稼働版 | 直前の版（保持） |
| --- | --- | --- |
| Control Plane | `control-plane-d20887b844b0-9287f24f5b687891` | `control-plane-82266bea7cca-fcbed40053bdaa5f` |
| Web | `web-a51121678d27-85ec42a703390d7e` | `web-c2b946fe9c84-29709b0783ee07f9` |

稼働版と直前の計4件を保持する。ほかに旧ランタイムや成功記録・参照元の確認が不十分な42件、命名形式の異なる7件は候補から除外した。履歴だけから削除を判断せず、現在の参照と照合した。

### Control Planeの候補（13件）

- `control-plane-3136fdf165ce-74d6ef30f3a0e836`
- `control-plane-36b647624dc4-55a18cfb1a985959`
- `control-plane-4bf524c5ffe7-0d935fbd6a52fb82`
- `control-plane-746520c3c332-0471860616d6bf1c`
- `control-plane-7712161c38fd-46721da375bd8e4c`
- `control-plane-80a6048fc1cc-0b26064228f5850b`
- `control-plane-81a55d666c0e-17ddfd29fbc4a705`
- `control-plane-c81dc98fc376-95352d33b0b1472a`
- `control-plane-d66cb8a4f34c-55a18cfb1a985959`
- `control-plane-dc1fc67649b2-55a18cfb1a985959`
- `control-plane-ecd2b5c7783a-dedc966658b8f50e`
- `control-plane-f72d5ef1bf27-17ddfd29fbc4a705`
- `control-plane-f9c1ecf18dc5-9b9d162efed3102f`

### Webの候補（30件）

- `web-010bc65fe78e-00af2aea1cf0b12b`
- `web-02bb4762bc9f-8a204502f818ff9f`
- `web-1b07b3c7b745-856a46b8ed2c3d90`
- `web-246d9cd013ef-598e56c37d33c1c7`
- `web-278fe264edba-66a2768835dee1d9`
- `web-4c61fc2e5d97-9936f61494402639`
- `web-52c9de93fd0c-8952103427ce2a48`
- `web-588d4b770288-9e701d7a5f44be69`
- `web-588d4b770288-b50dab7a4f1dd14c`
- `web-5c9ef2425d14-d23d4d778dace4c5`
- `web-5cba6be05547-0a440ad38d2f821f`
- `web-627f9323c545-9ee6dd2e0dcf9517`
- `web-68adf446fa8f-26e559ad2ba9c16f`
- `web-797928287e81-cd8b8f108e797de4`
- `web-89a7054c5c95-0817e2c50940d5a6`
- `web-91479b0c1b28-6f849da892273b6f`
- `web-a4f32f2a642e-2b3932abd4825375`
- `web-acbd75631109-214d1eedb242e709`
- `web-b6fecf20b1d0-330ea16b43612fe8`
- `web-b96ad14a5265-49ac506b246aa8a3`
- `web-ba687ac34183-d38df576d10c8a08`
- `web-bd60a54b1e2e-cc27bd10c2a5e3bd`
- `web-bd60a54b1e2e-cceaf3e2ab0196c4`
- `web-c493491fd1ec-08cec50a0a47f50b`
- `web-cb37987e5e09-3a9a76d77f5d2e12`
- `web-e205a3a467ec-1d2452213fd2a5e9`
- `web-ea011e04c5bb-4c1e9ea3f0b23c04`
- `web-f0f4ae5873f1-6abec0ffec23e0c3`
- `web-f4629f73bc28-50105f0d377c40c7`
- `web-f75b894dc9bc-043567753e1d42da`

## Follow-up

削除は今回の確認範囲に含まない。実施する場合は対象の明示と承認を得て、直前に稼働・切り戻し・保留中の配布やリンクの参照を再確認する。稼働版が変わった場合は一覧を作り直す。
