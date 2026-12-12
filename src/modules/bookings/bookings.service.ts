import { Injectable } from '@nestjs/common';
import { DataRes, PageDto } from 'src/common/dtos/respones.dto';
import { BookingStatus } from 'src/common/helpers/enum';
import { ErrorMes } from 'src/common/helpers/errorMessage';
import { UsersRepository } from '../users/users.repository';
import { BookingsRepository } from './bookings.repository';
import {
  CreateBookingDto,
  CreateBookingPublicDto,
} from './dto/create-booking.dto';
import { QueryCTVBookingDto } from './dto/query-ctv-booking.dto';
import { QueryMyBookingDto } from './dto/query-my-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { Booking } from './entities/booking.entity';
import { generateCode } from 'src/common/helpers/utils';
import { QueryBookingDto } from './dto/query-booking.dto';
import { QueryDemandsDto } from './dto/query-demands.dto';
import { DemandItemDto } from './dto/dto';
import { CreateCustomerDemandDto } from './dto/create-customer-demand.dto';

@Injectable()
export class BookingsService {
  constructor(
    private readonly bookingsRepository: BookingsRepository,
    private readonly usersRepository: UsersRepository
  ) { }


  async create(
    dto: CreateBookingDto,
  ): Promise<DataRes<Booking>> {
    try {
      const bookingCode = generateCode();

      const booking = await this.bookingsRepository.createBooking({
        booking_code: bookingCode,
        rental_id: dto.rental_id,
        room_id: dto.room_id,
        customer_name: dto.customer_name.trim(),
        customer_phone: dto.customer_phone.trim(),
        referrer_phone: dto.referrer_phone?.trim() || null,
        customer_note: dto.customer_note,
        admin_note: dto.admin_note,
        viewing_at: dto.viewing_at,
        status: dto.status ?? BookingStatus.Pending,
      });

      return DataRes.success(booking);
    } catch (error) {
      return DataRes.failed(ErrorMes.BOOKING_CREATE);
    }
  }

  async update(
    id: string,
    dto: UpdateBookingDto,
  ): Promise<DataRes<Booking>> {
    try {
      const detail = await this.bookingsRepository.findOneBooking(id);
      if (!detail) {
        return DataRes.failed(ErrorMes.BOOKING_UPDATE);
      }

      // Chỉ chặn khi client chủ động gửi false
      if (detail.is_paid_commission && dto.is_paid_commission === false) {
        return DataRes.failed('Không thể cập nhật từ đã trả sang chưa trả');
      }

      if (
        detail.is_paid_commission &&
        dto.referrer_phone !== undefined &&
        (dto.referrer_phone?.trim() || null) !== detail.referrer_phone
      ) {
        return DataRes.failed('Không thể đổi SĐT CTV khách khi đã chi hoa hồng');
      }

      // Chỉ đưa vào patch những field client có gửi (khác undefined)
      const patch: Partial<Booking> = {};

      if (dto.customer_name !== undefined && dto.customer_name !== null) {
        patch.customer_name = dto.customer_name.trim();
      }
      if (dto.customer_phone !== undefined && dto.customer_phone !== null) {
        patch.customer_phone = dto.customer_phone.trim();
      }
      if (dto.viewing_at !== undefined && dto.viewing_at !== null) {
        patch.viewing_at = dto.viewing_at;
      }
      if (dto.status !== undefined && dto.status !== null) {
        patch.status = dto.status;
      }
      if (dto.is_paid_commission !== undefined && dto.is_paid_commission !== null) {
        patch.is_paid_commission = dto.is_paid_commission;
      }

      // Field nullable: '' hoặc null => xoá (null)
      if (dto.customer_note !== undefined) {
        patch.customer_note = dto.customer_note?.trim() || null;
      }
      if (dto.admin_note !== undefined) {
        patch.admin_note = dto.admin_note?.trim() || null;
      }
      if (dto.referrer_phone !== undefined) {
        patch.referrer_phone = dto.referrer_phone?.trim() || null;
      }

      if (Object.keys(patch).length === 0) {
        return DataRes.success(detail); // không có gì để cập nhật
      }

      const booking = await this.bookingsRepository.updateBooking(id, patch);
      if (!booking) {
        return DataRes.failed(ErrorMes.BOOKING_UPDATE);
      }

      return DataRes.success(booking);
    } catch (error) {
      console.error('[BookingsService][update]', error);
      return DataRes.failed(ErrorMes.BOOKING_UPDATE);
    }
  }

  async getBooking(
    id: string,
  ): Promise<DataRes<Booking>> {
    try {
      const booking = await this.bookingsRepository.findOneBooking(id);

      if (!booking) {
        return DataRes.failed(ErrorMes.BOOKING_GET_DETAIL);
      }

      return DataRes.success(booking);
    } catch (error) {
      return DataRes.failed(ErrorMes.BOOKING_GET_DETAIL);
    }
  }

  async getBookings(
    query: QueryBookingDto,
  ): Promise<DataRes<PageDto<Booking>>> {
    try {
      const bookings = await this.bookingsRepository.getBookings(query);

      return DataRes.success(bookings);
    } catch (error) {
      console.error('[BookingsService][getBookings]', error);
      return DataRes.failed(ErrorMes.BOOKING_GET_LIST);
    }
  }

  async remove(id: string): Promise<DataRes<null>> {
    try {
      const removed = await this.bookingsRepository.removeBooking(id);

      if (!removed) {
        return DataRes.failed(ErrorMes.BOOKING_REMOVE);
      }

      return DataRes.success(null);
    } catch (error) {
      return DataRes.failed(ErrorMes.BOOKING_REMOVE);
    }
  }

  // CUSTOMER

  async customerCreate(
    dto: CreateBookingPublicDto,
  ): Promise<DataRes<any>> {
    try {
      const bookingCode = generateCode();

      const booking = await this.bookingsRepository.createBooking({
        booking_code: bookingCode,
        room_id: dto.room_id,
        rental_id: dto.rental_id,
        customer_name: dto.customer_name,
        customer_phone: dto.customer_phone.trim(),
        customer_note: dto.customer_note,
        viewing_at: dto.viewing_at,
        referrer_phone: dto.referrer_phone ? dto.referrer_phone.trim() : null,
        status: BookingStatus.Pending,
      });

      const user = await this.usersRepository.findOneUserByPhone(dto.customer_phone);

      return DataRes.success({
        ...booking,
        user_exists: !!user,
        prefill: user ? null : {
          name: dto.customer_name,
          phone: dto.customer_phone
        }
      });
    } catch (error) {
      return DataRes.failed(
        'Đặt lịch xem phòng thất bại',
      );
    }
  }

  async createCustomerDemandPublic(
    dto: CreateCustomerDemandDto,
  ): Promise<DataRes<any>> {
    try {
      const bookingCode = generateCode();

      const booking = await this.bookingsRepository.createBooking({
        booking_code: bookingCode,
        customer_name: dto.customer_name,
        customer_phone: dto.customer_phone.trim(),
        customer_note: dto.customer_note,
        viewing_at: dto.viewing_at,
        referrer_phone: dto.referrer_phone ? dto.referrer_phone.trim() : null,
        status: BookingStatus.Request,
      });

      const user = await this.usersRepository.findOneUserByPhone(dto.customer_phone);

      return DataRes.success({
        ...booking,
        user_exists: !!user,
        prefill: user ? null : {
          name: dto.customer_name,
          phone: dto.customer_phone
        }
      });
    } catch (error) {
      return DataRes.failed(
        'Tạo nhu cầu thất bại',
      );
    }
  }

  async getMyBookingsByPhone(
    phone: string,
    query: QueryMyBookingDto,
  ): Promise<DataRes<PageDto<Booking>>> {
    try {
      const bookings = await this.bookingsRepository.getMyBookingsByPhone(phone, query);

      return DataRes.success(bookings);
    } catch (error) {
      return DataRes.failed(ErrorMes.BOOKING_GET_LIST);
    }
  }

  async getBookingsByReferrerPhone(
    phone: string,
    query: QueryCTVBookingDto,
  ): Promise<DataRes<PageDto<Booking>>> {
    try {
      const bookings = await this.bookingsRepository.getBookingsByReferrerPhone(
        phone,
        query,
      );

      return DataRes.success(bookings);
    } catch (error) {
      return DataRes.failed(ErrorMes.BOOKING_GET_LIST);
    }
  }

  async getDemands(
    query: QueryDemandsDto,
  ): Promise<DataRes<PageDto<DemandItemDto>>> {
    try {
      const demands = await this.bookingsRepository.getDemands(query);

      return DataRes.success(demands);
    } catch (error) {
      return DataRes.failed(ErrorMes.DEMANDS_GET_LIST);
    }
  }

}
