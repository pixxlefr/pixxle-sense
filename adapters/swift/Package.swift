// swift-tools-version: 5.9
/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import PackageDescription
let package = Package(
    name: "SenseKit",
    platforms: [.iOS("16.4"), .macOS("13.3")],
    products: [.library(name: "SenseKit", targets: ["SenseKit"])],
    targets: [
        .target(name: "SenseKit", resources: [.process("Resources")]),
        .testTarget(name: "SenseKitTests", dependencies: ["SenseKit"])
    ]
)
