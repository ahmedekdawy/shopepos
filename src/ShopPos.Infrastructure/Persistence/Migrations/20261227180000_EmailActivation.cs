using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ShopPos.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261227180000_EmailActivation : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(
            name: "ck_tenant_status",
            table: "tenant");

        migrationBuilder.AddColumn<string>(
            name: "activation_token_hash",
            table: "tenant",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<DateTimeOffset>(
            name: "activation_expires_at",
            table: "tenant",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.AddColumn<DateTimeOffset>(
            name: "activated_at",
            table: "tenant",
            type: "timestamp with time zone",
            nullable: true);

        // Tenants registered before email activation were waiting for admin
        // review; they now wait for email activation instead and can request
        // a link with registrations/resend. Legacy "rejected" rows stay as-is.
        migrationBuilder.Sql("update tenant set status = 'pending_email' where status = 'pending'");

        migrationBuilder.CreateIndex(
            name: "ix_tenant_activation_token_hash",
            table: "tenant",
            column: "activation_token_hash",
            unique: true);

        migrationBuilder.AddCheckConstraint(
            name: "ck_tenant_status",
            table: "tenant",
            sql: "status in ('active','pending_email','pending','rejected')");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(
            name: "ck_tenant_status",
            table: "tenant");

        migrationBuilder.DropIndex(
            name: "ix_tenant_activation_token_hash",
            table: "tenant");

        migrationBuilder.Sql("update tenant set status = 'pending' where status = 'pending_email'");

        migrationBuilder.DropColumn(
            name: "activation_token_hash",
            table: "tenant");

        migrationBuilder.DropColumn(
            name: "activation_expires_at",
            table: "tenant");

        migrationBuilder.DropColumn(
            name: "activated_at",
            table: "tenant");

        migrationBuilder.AddCheckConstraint(
            name: "ck_tenant_status",
            table: "tenant",
            sql: "status in ('active','pending','rejected')");
    }
}
