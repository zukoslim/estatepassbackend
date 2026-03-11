import nodemailer from 'nodemailer'
import { env } from '../config/env'
import logger from '../utils/logger'

const transporter = nodemailer.createTransport({
  host: env.EMAIL_HOST,
  port: env.EMAIL_PORT,
  secure: false,
  auth: {
    user: env.EMAIL_USER,
    pass: env.EMAIL_PASS,
  },
})

export const sendWelcomeEmail = async (
  email: string,
  firstName: string,
  tempPassword: string,
  estateName: string
) => {
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: email,
      subject: `Welcome to ${estateName} - Estate Pass`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #2563EB; padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0;">Estate Pass</h1>
          </div>
          <div style="padding: 32px; background: #f9f9f9;">
            <h2>Welcome, ${firstName}!</h2>
            <p>You have been registered as a resident of <strong>${estateName}</strong>.</p>
            <p>Your login credentials are:</p>
            <div style="background: white; padding: 16px; border-radius: 8px; border: 1px solid #e0e0e0;">
              <p style="margin: 0;"><strong>Email:</strong> ${email}</p>
              <p style="margin: 8px 0 0;"><strong>Temporary Password:</strong> 
                <span style="font-size: 20px; font-weight: bold; color: #2563EB; letter-spacing: 2px;">
                  ${tempPassword}
                </span>
              </p>
            </div>
            <p style="color: #EF4444; margin-top: 16px;">
              ⚠️ You will be required to change your password on first login.
            </p>
            <p>Download the Estate Pass app to get started.</p>
          </div>
          <div style="padding: 16px; text-align: center; color: #888; font-size: 12px;">
            © ${new Date().getFullYear()} Estate Pass. All rights reserved.
          </div>
        </div>
      `,
    })
    logger.info(`Welcome email sent to ${email}`)
  } catch (error) {
    logger.error(`Failed to send welcome email to ${email}: ${error}`)
    // Don't throw - email failure shouldn't block user creation
  }
}

export const sendPasswordResetEmail = async (
  email: string,
  firstName: string,
  tempPassword: string
) => {
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: email,
      subject: 'Estate Pass - Password Reset',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #2563EB; padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0;">Estate Pass</h1>
          </div>
          <div style="padding: 32px; background: #f9f9f9;">
            <h2>Password Reset</h2>
            <p>Hi ${firstName}, your password has been reset.</p>
            <div style="background: white; padding: 16px; border-radius: 8px; border: 1px solid #e0e0e0;">
              <p style="margin: 0;"><strong>New Temporary Password:</strong>
                <span style="font-size: 20px; font-weight: bold; color: #2563EB; letter-spacing: 2px;">
                  ${tempPassword}
                </span>
              </p>
            </div>
            <p style="color: #EF4444; margin-top: 16px;">
              ⚠️ Please login and change your password immediately.
            </p>
          </div>
        </div>
      `,
    })
    logger.info(`Password reset email sent to ${email}`)
  } catch (error) {
    logger.error(`Failed to send password reset email to ${email}: ${error}`)
  }
}